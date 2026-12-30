<script setup lang="ts">
import { VueFinalModal } from '@final-modal/vue'
import { useId, useTemplateRef } from 'vue'
import './confirm-modal.css'

export interface Question {
  title: string
  text: string
  /** What the two buttons do, in a word or two. */
  yes: string
  no: string
  danger?: boolean
}

defineProps<Question>()
const emit = defineEmits<{ confirm: [], closed: [] }>()

const id = useId()
const harmless = useTemplateRef('harmless')
</script>

<template>
  <VueFinalModal
    v-slot="{ close }"
    class="confirm"
    overlay-class="confirm__overlay"
    content-class="confirm__content"
    overlay-transition="confirm"
    content-transition="confirm"
    :focus-trap="{ initialFocus: () => harmless!.focus({ preventScroll: true }) }"
    :aria-labelledby="`${id}-title`"
    :aria-describedby="`${id}-text`"
    @closed="emit('closed')"
  >
    <h2 :id="`${id}-title`">
      {{ title }}
    </h2>
    <p :id="`${id}-text`">
      {{ text }}
    </p>
    <div class="confirm__buttons">
      <button ref="harmless" type="button" class="button" @click="close()">
        {{ no }}
      </button>
      <button type="button" class="button" :class="danger ? 'confirm__danger' : 'button--primary'" @click="emit('confirm')">
        {{ yes }}
      </button>
    </div>
  </VueFinalModal>
</template>
