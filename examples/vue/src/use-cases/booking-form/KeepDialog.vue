<script setup lang="ts">
import { VueFinalModal } from '@final-modal/vue'
import { useId } from 'vue'

const emit = defineEmits<{ keep: [], discard: [] }>()
const id = useId()
</script>

<template>
  <VueFinalModal
    v-slot="{ close }"
    class="keep"
    overlay-class="keep__overlay"
    content-class="keep__content"
    overlay-transition="steps-overlay"
    content-transition="keep"
    :focus-trap="{ initialFocus: '.button' }"
    :aria-labelledby="`${id}-title`"
    :aria-describedby="`${id}-text`"
  >
    <h2 :id="`${id}-title`">
      Keep this booking for later?
    </h2>
    <p :id="`${id}-text`" class="muted">
      Nothing is booked yet. What you entered stays while this page is open.
    </p>
    <button type="button" class="button button--primary" @click="emit('keep'); close()">
      Keep for later
    </button>
    <button type="button" class="button" @click="close()">
      Go on booking
    </button>
    <button type="button" class="button keep__discard" @click="emit('discard'); close()">
      Discard
    </button>
  </VueFinalModal>
</template>
