<script setup lang="ts">
import type { ModalComponentEmits } from '../types/ModalComponent'
import type { VueFinalModalEmits } from '../types/VueFinalModalEmits'
import type { VfmInternal } from '~/plugin'
import { createModal, getContentTabindex, getSwipeView } from '@final-modal/core'
import { computed, onBeforeUnmount, onMounted, ref, useAttrs, watch } from 'vue'
import { VfmLayer } from '~/components/VfmLayer'
import { afterRender, lifecycleEvents, useCoreState, useMount } from '~/composables/useCore'
import { useInternalExposed } from '~/composables/useInternalExposed'
import { isTeleportDropped } from '~/composables/useTeleport'
import { layerListeners, mergeTransition } from '~/composables/useTransition'
import { useVfm } from '~/composables/useVfm'
import { vVisible } from '~/composables/vVisible'
import { useRequestStack, useVfmRequest } from '~/plugin'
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
    stack: useRequestStack(),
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
const teleportTarget = computed(() => props.teleportTo && (state.value.coveringElement ?? props.teleportTo))
/** Computed rather than watched, so a modal opened in setup carries its z-index in the server HTML. */
const zIndex = computed(() => visible.value ? props.zIndexFn?.({ index: state.value.index }) : undefined)
const contentTransition = computed(() => mergeTransition(props.contentTransition, state.value.appear))
const overlayTransition = computed(() => mergeTransition(props.overlayTransition, state.value.appear))
const contentListeners = layerListeners(modal.report.content, () => contentTransition.value)
const overlayListeners = layerListeners(modal.report.overlay, () => overlayTransition.value)

const swipe = computed(() => getSwipeView(state.value, props.swipeToClose))

const setRoot = (el: unknown) => modal.setElement('root', el as HTMLElement)
const setContent = (el: unknown) => modal.setElement('content', el as HTMLElement)
const setSwipeBanner = (el: unknown) => modal.setElement('swipeBanner', el as HTMLElement)

watch(() => [props.modelValue, props.lockScroll, props.focusTrap === false, props.background, props.overlayBehavior, props.hideOverlay], () => modal.sync())

const isDropped = isTeleportDropped(teleportTarget.value)
const isMounted = ref(false)
/**
 * Once mounted, it stays and only its content comes and goes. Vue before 3.5.28 takes the first elements of the body for one that
 * it hydrates open and in place, and removes them with it. Since 3.5.31 one that mounts waits for the page that `<Suspense>` loads.
 */
const hasTeleport = computed(() => isMounted.value || (!isDropped && (props.displayDirective !== 'if' || visible.value)))
/** It looks its target up only once, so it takes a new one when the page has replaced that. */
const teleportKey = ref(0)
let target: Element | null = null
function findTarget() {
  const to = teleportTarget.value
  target = typeof to === 'string' ? document.querySelector(to) : to as Element || null
}
watch(visible, (isVisible) => {
  if (!isVisible || !isMounted.value || !teleportTarget.value || target?.isConnected)
    return
  teleportKey.value++
  findTarget()
})
/** KeepAlive leaves what is teleported on the page. */
const hidden = useMount(modal, isDropped)
watch(teleportTarget, () => {
  findTarget()
  /** What Vue moves loses the focus. */
  if (!hidden.value)
    modal.mount()
}, { flush: 'post' })
onMounted(() => {
  isMounted.value = true
  findTarget()
  arrayMoveItemToLast(modals, modalExposed)
})
onBeforeUnmount(() => arrayRemoveItem(modals, modalExposed))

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
  <Teleport v-if="hasTeleport" :key="teleportKey" :to="teleportTarget || 'body'" :disabled="!teleportTarget">
    <div
      v-if="displayDirective !== 'if' || visible"
      v-show="!hidden && (displayDirective !== 'show' || visible)"
      role="dialog"
      :aria-modal="background === 'interactive' ? undefined : true"
      v-bind="attrs"
      :ref="setRoot"
      v-visible="displayDirective !== 'visible' || visible"
      class="vfm vfm--fixed vfm--inset"
      :class="{ 'vfm--prevent-none': background === 'interactive' || state.leaving }"
      :style="{ zIndex, ...swipe.root }"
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
          :class="[contentClass, swipe.content.class, { 'vfm--prevent-auto': background === 'interactive' && !state.leaving }]"
          :style="[contentStyle, swipe.content.style]"
          :tabindex="getContentTabindex(focusTrap)"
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
