<script setup lang="ts">
import type { Name } from '../../../shared/fixture'
import { VueFinalModal } from '@final-modal/vue'
import ModalContent from './ModalContent.vue'

defineProps<{ name: Name }>()
const open = defineModel<boolean>()
</script>

<template>
  <VueFinalModal v-model="open">
    <ModalContent :name="name" :close="() => open = false" />
  </VueFinalModal>
</template>
