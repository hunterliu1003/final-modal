<script setup lang="ts">
import { useModal } from '@final-modal/vue'

const { open } = useModal({
  attrs: { 'class': 'center', 'contentClass': 'card', 'aria-label': 'from Vue' },
  slots: { default: '<button>OK</button>' },
})
</script>

<template>
  <button type="button" @click="open()">
    Open from Vue
  </button>
</template>
