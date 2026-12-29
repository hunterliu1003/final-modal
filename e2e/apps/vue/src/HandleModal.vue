<script setup lang="ts">
import type { Name } from '../../../shared/fixture'
import { VueFinalModal } from '@final-modal/vue'
import ModalContent from './ModalContent.vue'

defineProps<{ name: Name, banner?: boolean }>()
</script>

<template>
  <VueFinalModal>
    <template #default="{ close }">
      <ModalContent :name="name" :close="close" />
    </template>
    <template v-if="banner" #swipe-banner>
      <div id="banner" />
    </template>
  </VueFinalModal>
</template>
