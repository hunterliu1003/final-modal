<script setup lang="ts">
import { useModal } from '@final-modal/vue'
import ConfirmModal from '../confirm-modal/ConfirmModal.vue'

const { open, close } = useModal({
  component: ConfirmModal,
  attrs: {
    title: 'Cancel your visit?',
    text: 'Friday, May 14 at 11:00, two tickets.',
    yes: 'Cancel visit',
    no: 'Keep visit',
    onConfirm: () => close(),
  },
})
</script>

<template>
  <main class="stage">
    <button type="button" class="button" @click="open()">
      Cancel visit
    </button>
  </main>
</template>
