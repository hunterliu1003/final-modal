<script setup lang="ts">
import { ModalsContainer, useModal } from '@final-modal/vue'
import { ref } from 'vue'
import ConfirmModal from './ConfirmModal.vue'
import PageBehind from './PageBehind.vue'

const answer = ref('none')

const { open, close } = useModal({
  component: ConfirmModal,
  defaultModelValue: true,
  attrs: {
    onAnswer(given) {
      answer.value = given
      close()
    },
  },
})
</script>

<template>
  <PageBehind @open="open()">
    Your answer: {{ answer }}
  </PageBehind>
  <ModalsContainer />
</template>
