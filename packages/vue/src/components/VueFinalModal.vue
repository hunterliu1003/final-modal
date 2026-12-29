<script setup lang="ts">
import type { ModalComponentEmits } from '../types/ModalComponent'
import type { VueFinalModalEmits } from '../types/VueFinalModalEmits'
import type { VfmInternal } from '~/plugin'
import { createModal } from '@final-modal/core'
import { computed, getCurrentInstance, h, onBeforeUnmount, onMounted, useAttrs, watch } from 'vue'
import { VfmLayer } from '~/components/VfmLayer'
import { afterRender, lifecycleEvents, useCoreState } from '~/composables/useCore'
import { useInternalExposed } from '~/composables/useInternalExposed'
import { layerListeners, mergeTransition } from '~/composables/useTransition'
import { useVfm } from '~/composables/useVfm'
import { vVisible } from '~/composables/vVisible'
import { useVfmRequest } from '~/plugin'
import { vueFinalModalProps } from '~/types'
import { arrayMoveItemToLast, arrayRemoveItem } from '~/utils'

/** ModalComponentEmits adds the internal events useModal() listens to, which VueFinalModalEmits leaves out for wrappers. */
interface Emits extends VueFinalModalEmits, ModalComponentEmits {}

const props = defineProps(vueFinalModalProps)
const emit = defineEmits<Emits>()
defineSlots<{
  'default'?: (props: { close: () => void }) => void
  'swipe-banner'?: () => void
}>()

const attrs = useAttrs()

const vfm = useVfm() as VfmInternal
const request = useVfmRequest(vfm)
const { modals } = vfm
const { openedModals, openedModalOverlays } = request ?? vfm

const modal = createModal({
  options: () => props,
  owner: () => props.modelValue,
  events: { ...lifecycleEvents(emit), clickOutside: () => emit('clickOutside') },
  afterRender,
  registry: {
    opened() {
      arrayMoveItemToLast(openedModals, modalExposed)
      arrayMoveItemToLast(openedModalOverlays, modalExposed)
    },
    leaving: () => arrayRemoveItem(openedModalOverlays, modalExposed),
    closed: () => arrayRemoveItem(openedModals, modalExposed),
  },
  stack: request?.stack,
  server: !!request,
  /** Hydration points the vnode at the server-rendered node, still in the page, before setup; a vnode mounted again on the client still points at its old, detached node. */
  hydrating: props.modelValue && !!getCurrentInstance()?.vnode.el?.isConnected,
})
const state = useCoreState(modal)

const { modalExposed } = useInternalExposed(props, {
  overlayVisible: computed({ get: () => state.value.overlayVisible, set: modal.setOverlayVisible }),
  status: computed(() => state.value.status),
  toggle: modal.toggle,
})

const visible = computed(() => state.value.visible)
/** Falsy to render in place. The server renderer drops a Teleport without `to` even when it is disabled, so the template still gives it one. */
const teleportTarget = computed(() => props.teleportTo && (state.value.coveringDialog ?? props.teleportTo))
/** Computed rather than watched, so a modal opened in setup carries its z-index in the server HTML. */
const zIndex = computed(() => visible.value ? props.zIndexFn?.({ index: state.value.index }) : undefined)
const contentTransition = computed(() => mergeTransition(props.contentTransition, state.value.appear))
const overlayTransition = computed(() => mergeTransition(props.overlayTransition, state.value.appear))
const contentListeners = layerListeners(modal.layers.content)
const overlayListeners = layerListeners(modal.layers.overlay)

const bindSwipe = computed(() => {
  if (props.swipeToClose === 'none')
    return
  const { swiping, swipeOffset, status } = state.value
  const translate = props.swipeToClose === 'up' || props.swipeToClose === 'down' ? 'translateY' : 'translateX'
  return {
    /** Not while it opens or closes: its duration would count as the one of a transition. */
    class: { 'vfm-bounce-back': !swiping && status === 'opened' },
    style: { transform: `${translate}(${-swipeOffset}px)` },
  }
})

const setRoot = (el: unknown) => modal.setElement('root', el as HTMLElement)
const setContent = (el: unknown) => modal.setElement('content', el as HTMLElement)
const setSwipeBanner = (el: unknown) => modal.setElement('swipeBanner', el as HTMLElement)

watch([() => props.modelValue, () => props.lockScroll], () => modal.sync())

if (props.modelValue)
  modal.setOpen(true)

onMounted(() => {
  arrayMoveItemToLast(modals, modalExposed)
})

onBeforeUnmount(() => {
  modal.unmount()
  arrayRemoveItem(modals, modalExposed)
  arrayRemoveItem(openedModals, modalExposed)
  arrayRemoveItem(openedModalOverlays, modalExposed)
})

function closeFromSlot() {
  modal.setOpen(false)
}

function SwipeBanners() {
  return [
    h('div', { class: 'vfm-swipe-banner-back', onTouchstart: (e: TouchEvent) => props.swipeToClose === 'left' && e.preventDefault() }),
    h('div', { class: 'vfm-swipe-banner-forward', onTouchstart: (e: TouchEvent) => props.swipeToClose === 'right' && e.preventDefault() }),
  ]
}
</script>

<script lang="ts">
export default {
  inheritAttrs: false,
}
</script>

<template>
  <Teleport :to="teleportTarget || 'body'" :disabled="!teleportTarget">
    <div
      v-if="displayDirective !== 'if' || visible"
      v-show="displayDirective !== 'show' || visible"
      v-bind="attrs"
      :ref="setRoot"
      v-visible="displayDirective !== 'visible' || visible"
      class="vfm vfm--fixed vfm--inset"
      :class="{ 'vfm--prevent-none': background === 'interactive' || state.leaving }"
      :style="{ zIndex }"
      role="dialog"
      aria-modal="true"
    >
      <Transition v-if="!hideOverlay" v-bind="overlayTransition as object" v-on="overlayListeners">
        <VfmLayer
          :shown="state.overlayShown"
          :keep-layout="displayDirective === 'visible'"
          class="vfm__overlay vfm--overlay vfm--absolute vfm--inset vfm--prevent-none"
          :class="overlayClass"
          :style="overlayStyle"
          aria-hidden="true"
        />
      </Transition>
      <Transition v-bind="contentTransition as object" v-on="contentListeners">
        <VfmLayer
          :set-element="setContent"
          :shown="state.open"
          :keep-layout="displayDirective === 'visible'"
          class="vfm__content vfm--outline-none"
          :class="[contentClass, { 'vfm--prevent-auto': background === 'interactive' && !state.leaving }]"
          :style="contentStyle"
          tabindex="0"
          v-bind="bindSwipe"
        >
          <slot :close="closeFromSlot" />

          <div
            v-if="showSwipeBanner || preventNavigationGestures"
            :ref="setSwipeBanner"
            class="vfm-swipe-banner-container"
          >
            <slot v-if="showSwipeBanner" name="swipe-banner">
              <SwipeBanners />
            </slot>
            <SwipeBanners v-else />
          </div>
        </VfmLayer>
      </Transition>
    </div>
  </Teleport>
</template>

<style>
/* Layered, so that any unlayered style or a later layer such as Tailwind utilities overrides it. */
@layer vfm {
  .vfm--fixed {
    position: fixed;
  }
  .vfm--absolute {
    position: absolute;
  }
  .vfm--inset {
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
  }
  .vfm--overlay {
    z-index: -1;
    background-color: rgba(0, 0, 0, 0.5);
  }
  /* iOS 26 colors a home screen web app's status bar from a fixed overlay at the top, but not from one with a backdrop filter. */
  .vfm__overlay {
    backdrop-filter: blur(0px);
  }
  .vfm--prevent-none {
    pointer-events: none;
  }
  .vfm--prevent-auto {
    pointer-events: auto;
  }
  .vfm--outline-none:focus {
    outline: none;
  }

  @keyframes fade-in {
    from { opacity: 0; }
    to { opacity: 1; }
  }

  @keyframes fade-out {
    from { opacity: 1 }
    to { opacity: 0 }
  }

  .vfm-fade-enter-active {
    animation: fade-in .3s ease;
  }
  .vfm-fade-leave-active {
    animation: fade-out .3s ease;
  }
  .vfm-bounce-back {
    transition-property: transform;
    transition-duration: .3s;
  }

  .vfm-slide-up-enter-active,
  .vfm-slide-up-leave-active,
  .vfm-slide-down-enter-active,
  .vfm-slide-down-leave-active {
    transition: transform .3s ease;
  }
  .vfm-slide-down-enter-from,
  .vfm-slide-down-leave-to {
    transform: translateY(100vh) !important;
  }
  .vfm-slide-up-enter-from,
  .vfm-slide-up-leave-to {
    transform: translateY(-100vh) !important;
  }

  .vfm-slide-right-enter-active,
  .vfm-slide-right-leave-active,
  .vfm-slide-left-enter-active,
  .vfm-slide-left-leave-active {
    transition: transform .3s ease;
  }
  .vfm-slide-right-enter-from,
  .vfm-slide-right-leave-to {
    transform: translateX(100vw) !important;
  }
  .vfm-slide-left-enter-from,
  .vfm-slide-left-leave-to {
    transform: translateX(-100vw) !important;
  }

  .vfm-swipe-banner-back,
  .vfm-swipe-banner-forward {
    position: fixed;
    top: 0;
    bottom: 0;
    width: 27px;
    z-index: 10;
  }
  .vfm-swipe-banner-back {
    left: 0;
  }
  .vfm-swipe-banner-forward {
    right: 0;
  }
}
</style>
