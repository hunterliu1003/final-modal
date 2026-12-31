<script setup lang="ts">
import type { VfmInternal } from '~/plugin'
import type { ModalComponentEmits } from '~/types'
import { createDialog } from '@final-modal/core'
import { computed, inject, onBeforeUnmount, onMounted, ref, ssrContextKey, useAttrs, watch } from 'vue'
import { lifecycleEvents, useCoreState, useMount, withRender } from '~/composables/useCore'
import { useInternalExposed } from '~/composables/useInternalExposed'
import { resolveVfm, useVfmRequest } from '~/plugin'
import { vueFinalDialogProps } from '~/types'
import { arrayMoveItemToLast, arrayRemoveItem } from '~/utils'

interface Emits extends ModalComponentEmits {
  /** The native events, declared so useModal() attrs can listen to them. */
  (e: 'cancel', event: Event): void
  (e: 'close', event: Event): void
}

defineOptions({ inheritAttrs: false })
const props = defineProps(vueFinalDialogProps)
const emit = defineEmits<Emits>()
defineSlots<{
  default?: (props: { close: () => void }) => void
}>()

/** useModal() hands keepAlive over as displayDirective for VueFinalModal; a dialog stays mounted either way. */
const attrs = useAttrs()
const dialogAttrs = computed(() => Object.fromEntries(Object.entries(attrs).filter(([name]) => name !== 'displayDirective')))

/** Only vfm.open(modalId), vfm.close(modalId) and closeAll() need a vfm: a dialog works without one. */
const vfm = resolveVfm() as VfmInternal | undefined
const request = vfm && useVfmRequest(vfm)
const openedModals = (request ?? vfm)?.openedModals

const dialog = createDialog({
  options: () => props,
  owner: () => props.modelValue,
  events: lifecycleEvents(emit),
  afterRender: withRender,
  modals: {
    server: inject(ssrContextKey, null) !== null,
    stack: request?.stack,
    opened: () => openedModals && arrayMoveItemToLast(openedModals, modalExposed),
    closed: () => openedModals && arrayRemoveItem(openedModals, modalExposed),
  },
})
const state = useCoreState(dialog)
const { modalExposed } = useInternalExposed(props, {
  overlayVisible: ref(false),
  status: computed(() => state.value.status),
  toggle: dialog.toggle,
})

watch([() => props.modelValue, () => props.lockScroll], () => dialog.sync())

useMount(dialog)
onMounted(() => vfm && arrayMoveItemToLast(vfm.modals, modalExposed))
onBeforeUnmount(() => vfm && arrayRemoveItem(vfm.modals, modalExposed))

const setElement = (el: unknown) => dialog.setElement(el as HTMLDialogElement)

function onCancel(event: Event) {
  emit('cancel', event)
  dialog.onCancel(event)
}

function onClose(event: Event) {
  dialog.onClose(() => emit('close', event))
}

function close() {
  dialog.setOpen(false)
}
</script>

<template>
  <dialog v-bind="dialogAttrs" :ref="setElement" :closedby="closedby" @cancel="onCancel" @close="onClose">
    <slot :close="close" />
  </dialog>
</template>
