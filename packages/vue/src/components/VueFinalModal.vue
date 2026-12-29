<script setup lang="ts">
import type { ModalComponentEmits } from '../types/ModalComponent'
import type { VueFinalModalEmits } from '../types/VueFinalModalEmits'
import type { VfmInternal } from '~/plugin'
import { createModal } from '@final-modal/core'
import { computed, getCurrentInstance, onActivated, onBeforeUnmount, onDeactivated, onMounted, ref, useAttrs, watch } from 'vue'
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

const events = lifecycleEvents(emit)
const modal = createModal({
  options: () => props,
  owner: () => props.modelValue,
  events: {
    ...events,
    clickOutside: () => emit('clickOutside'),
    statusChange(status) {
      if (status === 'closing')
        arrayRemoveItem(openedModalOverlays, modalExposed)
      events.statusChange(status)
    },
  },
  afterRender,
  modals: {
    server: !!request,
    stack: request?.stack,
    opened() {
      arrayMoveItemToLast(openedModals, modalExposed)
      arrayMoveItemToLast(openedModalOverlays, modalExposed)
    },
    closed() {
      arrayRemoveItem(openedModals, modalExposed)
      arrayRemoveItem(openedModalOverlays, modalExposed)
    },
  },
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
const contentListeners = layerListeners(modal.report.content)
const overlayListeners = layerListeners(modal.report.overlay)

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

/** Hydration points the vnode at the server-rendered node, still in the page, before setup; a vnode mounted again on the client still points at its old, detached node. */
modal.mount(!!getCurrentInstance()?.vnode.el?.isConnected)

onMounted(() => {
  arrayMoveItemToLast(modals, modalExposed)
})

/** KeepAlive leaves what is teleported on the page. */
const deactivated = ref(false)
onActivated(() => {
  deactivated.value = false
  modal.mount()
})
onDeactivated(() => {
  deactivated.value = true
  modal.suspend()
})

onBeforeUnmount(() => {
  modal.unmount()
  arrayRemoveItem(modals, modalExposed)
})

function closeFromSlot() {
  modal.setOpen(false)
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
      v-show="!deactivated && (displayDirective !== 'show' || visible)"
      v-bind="attrs"
      :ref="setRoot"
      v-visible="displayDirective !== 'visible' || visible"
      class="vfm vfm--fixed vfm--inset"
      :class="{ 'vfm--prevent-none': background === 'interactive' || state.leaving }"
      :style="{ zIndex }"
      role="dialog"
      :aria-modal="background === 'interactive' ? undefined : true"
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
              <div class="vfm-swipe-banner-back" />
              <div class="vfm-swipe-banner-forward" />
            </slot>
            <template v-else>
              <div class="vfm-swipe-banner-back" />
              <div class="vfm-swipe-banner-forward" />
            </template>
          </div>
        </VfmLayer>
      </Transition>
    </div>
  </Teleport>
</template>
