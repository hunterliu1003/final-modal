<script setup lang="ts">
import { VueFinalModal } from '@final-modal/vue'
import { ref } from 'vue'
import { texts } from '../../shared/texts'
import PageBehind from './PageBehind.vue'

defineOptions({ inheritAttrs: false })
defineProps<{ name: string, status?: string }>()

const open = ref(true)
</script>

<template>
  <PageBehind @open="open = true">
    {{ status }}
  </PageBehind>

  <VueFinalModal v-slot="{ close }" v-bind="$attrs" v-model="open" class="modal" aria-labelledby="modal-title">
    <h2 id="modal-title" class="modal__title">
      {{ name }}
    </h2>
    <p class="modal__text">
      {{ status ?? texts[name] }}
    </p>
    <label class="modal__field">
      Note
      <input>
    </label>
    <div class="modal__buttons">
      <slot />
      <button type="button" class="button" @click="close()">
        Close
      </button>
    </div>
  </VueFinalModal>
</template>
