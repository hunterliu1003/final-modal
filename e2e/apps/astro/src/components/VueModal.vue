<script setup lang="ts">
import { VueFinalModal } from '@final-modal/vue'
import Island from './Island.vue'
</script>

<template>
  <Island :modal="VueFinalModal">
    <slot />
  </Island>
</template>
