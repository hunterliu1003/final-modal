<script setup lang="ts">
import { VueFinalDialog } from '@final-modal/vue'
import { ref } from 'vue'
import { texts } from '../../shared/texts'
import PageBehind from './PageBehind.vue'

defineOptions({ inheritAttrs: false })
defineProps<{ name: string }>()

const open = ref(true)
</script>

<template>
  <PageBehind @open="open = true" />

  <VueFinalDialog v-slot="{ close }" v-bind="$attrs" v-model="open" class="card" aria-labelledby="dialog-title">
    <h2 id="dialog-title" class="modal__title">
      {{ name }}
    </h2>
    <p class="modal__text">
      {{ texts[name] }}
    </p>
    <div class="modal__buttons">
      <slot />
      <button type="button" class="button" @click="close()">
        Close
      </button>
    </div>
  </VueFinalDialog>
</template>
