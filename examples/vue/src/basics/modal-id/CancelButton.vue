<script setup lang="ts">
import { useVfm } from '@final-modal/vue'

const vfm = useVfm()
</script>

<template>
  <button type="button" class="button" @click="vfm.open('cancel-visit')">
    Cancel visit
  </button>
</template>
