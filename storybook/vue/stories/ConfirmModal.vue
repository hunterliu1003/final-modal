<script setup lang="ts">
import { VueFinalModal } from '@final-modal/vue'
import { texts } from '../../shared/texts'

defineEmits<{ answer: [answer: string] }>()
</script>

<template>
  <VueFinalModal
    class="modal"
    content-class="card"
    content-transition="vfm-fade"
    overlay-transition="vfm-fade"
    aria-labelledby="modal-title"
  >
    <h2 id="modal-title" class="modal__title">
      Are you sure?
    </h2>
    <p class="modal__text">
      {{ texts.Confirm }}
    </p>
    <div class="modal__buttons">
      <button type="button" class="button button--primary" @click="$emit('answer', 'yes')">
        Yes
      </button>
      <button type="button" class="button" @click="$emit('answer', 'no')">
        No
      </button>
    </div>
  </VueFinalModal>
</template>
