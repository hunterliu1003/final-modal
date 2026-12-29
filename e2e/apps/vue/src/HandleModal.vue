<script setup lang="ts">
import type { Name } from '../../../shared/fixture'
import { VueFinalModal } from '@final-modal/vue'
import ModalContent from './ModalContent.vue'

defineProps<{ name: Name, banner?: boolean, text?: string }>()
</script>

<template>
  <VueFinalModal>
    <template #default="{ close }">
      <ModalContent :name="name" :close="close" :text="text" />
    </template>
    <template v-if="banner" #swipe-banner>
      <div id="banner" />
    </template>
  </VueFinalModal>
</template>
