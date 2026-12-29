<script setup lang="ts">
import { VueFinalModal } from '@final-modal/vue'
import { ref, useId, useTemplateRef } from 'vue'
import './note.css'

const emit = defineEmits<{ send: [note: string] }>()

const id = useId()
const field = useTemplateRef('field')
const note = ref('')
</script>

<template>
  <VueFinalModal
    v-slot="{ close }"
    class="note"
    overlay-class="note__overlay"
    content-class="note__content"
    overlay-transition="note"
    content-transition="note"
    :focus-trap="{ initialFocus: () => field! }"
    :aria-labelledby="id"
  >
    <form @submit.prevent="emit('send', note)">
      <h2 :id>
        A note to the museum
      </h2>
      <label class="field">
        <span>What did you like, and what not?</span>
        <textarea ref="field" v-model="note" required />
      </label>
      <div class="note__buttons">
        <button type="button" class="button" @click="close()">
          Later
        </button>
        <button type="submit" class="button button--primary">
          Send
        </button>
      </div>
    </form>
  </VueFinalModal>
</template>
