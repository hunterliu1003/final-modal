<script setup lang="ts">
import type { ModalComponentEmits } from '@final-modal/vue'
import { modalComponentProps, useModalLifecycle } from '@final-modal/vue'
import { ref } from 'vue'

const props = defineProps(modalComponentProps)
const emit = defineEmits<ModalComponentEmits>()

const dialog = ref<HTMLDialogElement>()
const { isOpen, reportClosed } = useModalLifecycle(props, emit, {
  open: () => dialog.value!.showModal(),
  close: () => dialog.value!.close(),
})

function onClose() {
  if (!dialog.value!.open)
    reportClosed()
}
</script>

<template>
  <dialog ref="dialog" @cancel.prevent="isOpen = false" @close="onClose">
    <slot :close="() => isOpen = false" />
  </dialog>
</template>
