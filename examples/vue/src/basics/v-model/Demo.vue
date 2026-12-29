<script setup lang="ts">
import { ref } from 'vue'
import ConfirmModal from '../confirm-modal/ConfirmModal.vue'

const show = ref(false)
</script>

<template>
  <main class="stage">
    <button type="button" class="button" @click="show = true">
      Cancel visit
    </button>
  </main>
  <ConfirmModal
    v-model="show"
    title="Cancel your visit?"
    text="Friday, May 14 at 11:00, two tickets."
    yes="Cancel visit"
    no="Keep visit"
    @confirm="show = false"
  />
</template>
