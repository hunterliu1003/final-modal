<script setup lang="ts">
import { useModal } from '@final-modal/vue'
import { ref } from 'vue'
import ConfirmModal from './ConfirmModal.vue'

const cancelled = ref(false)

const { open, close } = useModal({
  component: ConfirmModal,
  attrs: {
    title: 'Cancel your visit?',
    text: 'Friday, May 14 at 11:00, two tickets. You get your money back.',
    yes: 'Cancel visit',
    no: 'Keep visit',
    danger: true,
    onConfirm() {
      cancelled.value = true
      close()
    },
  },
})
</script>

<template>
  <main class="stage">
    <h1>Your visit</h1>
    <p role="status">
      {{ cancelled ? 'It is cancelled. Your money is on its way.' : 'Friday, May 14 at 11:00, two tickets' }}
    </p>
    <!-- One button, so that the focus has somewhere to come back to. -->
    <button type="button" class="button" @click="cancelled ? cancelled = false : open()">
      {{ cancelled ? 'Book it again' : 'Cancel visit' }}
    </button>
  </main>
</template>
