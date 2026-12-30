<script setup lang="ts">
import { useVfm, VueFinalDialog, VueFinalModal } from '@final-modal/vue'
import { ref } from 'vue'
import { answer, ask, NAMES } from '../../../mixed/island'

const vfm = useVfm()
const modal = ref(false)
const dialog = ref(false)
answer({
  'vue': () => modal.value = true,
  'vue-dialog': () => dialog.value = true,
  'close all of vue': () => vfm.closeAll(),
})
</script>

<template>
  <VueFinalModal v-model="modal" class="center" content-class="box" aria-label="vue">
    <button v-for="name in NAMES" :key="name" @click="ask(name)">
      {{ name }}
    </button>
  </VueFinalModal>
  <VueFinalDialog v-model="dialog" aria-label="vue-dialog">
    <button v-for="name in NAMES" :key="name" @click="ask(name)">
      {{ name }}
    </button>
  </VueFinalDialog>
</template>
