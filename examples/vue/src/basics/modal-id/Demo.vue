<script setup lang="ts">
import { useVfm } from '@final-modal/vue'
import ConfirmModal from '../confirm-modal/ConfirmModal.vue'
import CancelButton from './CancelButton.vue'

const vfm = useVfm()
</script>

<template>
  <main class="stage">
    <CancelButton />
  </main>
  <ConfirmModal
    modal-id="cancel-visit"
    title="Cancel your visit?"
    text="Friday, May 14 at 11:00, two tickets."
    yes="Cancel visit"
    no="Keep visit"
    @confirm="vfm.close('cancel-visit')"
  />
</template>
