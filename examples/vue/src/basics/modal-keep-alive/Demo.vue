<script setup lang="ts">
import { useModal } from '@final-modal/vue'
import { onBeforeUnmount, ref } from 'vue'
import NoteModal from './NoteModal.vue'

const sent = ref(false)

const { open, close, destroy } = useModal({
  component: NoteModal,
  keepAlive: true,
  attrs: {
    async onSend() {
      sent.value = true
      /** Opened again before it was gone, it stays. */
      if (await close() === 'closed')
        destroy()
    },
  },
})

/** Kept alive, the modal does not go away with this component. */
onBeforeUnmount(destroy)
</script>

<template>
  <main class="stage">
    <h1>How was your visit?</h1>
    <p role="status">
      {{ sent ? 'Thank you. We read every note.' : 'Your note goes to the people who hang the art.' }}
    </p>
    <button type="button" class="button button--primary" @click="open()">
      Write a note
    </button>
  </main>
</template>
