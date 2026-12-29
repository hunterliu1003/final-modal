<script setup lang="ts">
import { ref } from 'vue'
import { refused } from '../../shared/texts'
import ModalPage from './ModalPage.vue'

/** It opens at once the first time. */
const left = ref(0)

function refuse({ stop }: { stop: () => void }) {
  if (left.value > 0)
    stop()
  left.value = left.value > 0 ? left.value - 1 : 3
}
</script>

<template>
  <ModalPage name="Stopped" :status="refused(left)" @before-open="refuse" @before-close="refuse" />
</template>
