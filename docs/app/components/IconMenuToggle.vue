<script setup lang="ts">
import DocusMenuToggle from 'docus/app/components/IconMenuToggle.vue'

defineProps<{ open: boolean }>()
</script>

<template>
  <DocusMenuToggle :open="open" aria-label="Menu" :aria-expanded="open" />
</template>
