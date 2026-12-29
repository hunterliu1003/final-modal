<script setup lang="ts">
import type { VfmInternal } from '~/plugin'
import type { ModalComponentEmits } from '~/types'
import { createDialog } from '@final-modal/core'
import { computed, onActivated, onBeforeUnmount, onDeactivated, onMounted, ref, useAttrs, watch } from 'vue'
import { afterRender, lifecycleEvents, useCoreState } from '~/composables/useCore'
import { useInternalExposed } from '~/composables/useInternalExposed'
import { resolveVfm } from '~/plugin'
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

const dialogEl = ref<HTMLDialogElement>()

/** useModal() hands keepAlive over as displayDirective for VueFinalModal; a dialog stays mounted either way. */
const attrs = useAttrs()
const dialogAttrs = computed(() => Object.fromEntries(Object.entries(attrs).filter(([name]) => name !== 'displayDirective')))

/** Only vfm.open(modalId), vfm.close(modalId) and closeAll() need a vfm: a dialog works without one. */
const vfm = resolveVfm() as VfmInternal | undefined

const dialog = createDialog({
  element: () => dialogEl.value,
  options: () => props,
  owner: () => props.modelValue,
  events: lifecycleEvents(emit),
  afterRender,
  registry: vfm && {
    opened: () => arrayMoveItemToLast(vfm.openedModals, modalExposed),
    closed: () => arrayRemoveItem(vfm.openedModals, modalExposed),
  },
})
const state = useCoreState(dialog)
const { modalExposed } = useInternalExposed(props, {
  overlayVisible: ref(false),
  status: computed(() => state.value.status),
  toggle: dialog.toggle,
})

watch([() => props.modelValue, () => props.lockScroll], () => dialog.sync())

if (props.modelValue)
  dialog.setOpen(true)

onMounted(() => {
  dialog.mount()
  if (vfm)
    arrayMoveItemToLast(vfm.modals, modalExposed)
})

onActivated(() => dialog.mount())
onDeactivated(() => dialog.suspend())

onBeforeUnmount(() => {
  dialog.unmount()
  if (vfm)
    arrayRemoveItem(vfm.modals, modalExposed)
})

function onCancel(event: Event) {
  emit('cancel', event)
  dialog.onCancel(event)
}

function onClose(event: Event) {
  emit('close', event)
  dialog.onClose()
}

function close() {
  dialog.setOpen(false)
}
</script>

<template>
  <dialog v-bind="dialogAttrs" ref="dialogEl" :closedby="closedby" @cancel="onCancel" @close="onClose">
    <slot :close="close" />
  </dialog>
</template>
