<script setup lang="ts">
import { useVfm, VueFinalModal } from '@final-modal/vue'
import { onMounted } from 'vue'
import { texts } from '../../shared/texts'
import PageBehind from './PageBehind.vue'

const { open } = useVfm()

onMounted(() => open('greeting'))
</script>

<template>
  <PageBehind @open="open('greeting')" />

  <VueFinalModal
    v-slot="{ close }"
    modal-id="greeting"
    class="modal"
    content-class="card"
    content-transition="vfm-fade"
    overlay-transition="vfm-fade"
    aria-labelledby="modal-title"
  >
    <h2 id="modal-title" class="modal__title">
      By id
    </h2>
    <p class="modal__text">
      {{ texts['By id'] }}
    </p>
    <div class="modal__buttons">
      <button type="button" class="button" @click="close()">
        Close
      </button>
    </div>
  </VueFinalModal>
</template>
