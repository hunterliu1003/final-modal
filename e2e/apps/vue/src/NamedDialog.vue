<script setup lang="ts">
import { VueFinalDialog } from '@final-modal/vue'
import { useFixture } from './fixture'
import ModalContent from './ModalContent.vue'

const { fixture, state } = useFixture()
const events = fixture.events('d')
</script>

<template>
  <VueFinalDialog
    v-if="state.mounted.d"
    id="d"
    v-bind="{ ...state.props.d.attributes, closedby: state.props.d.closedby }"
    :model-value="state.shows.d"
    :modal-id="state.props.d.modalId"
    :modal="state.props.d.modal ?? true"
    :lock-scroll="state.props.d.lockScroll"
    @update:model-value="events.change"
    @before-open="events.beforeOpen"
    @opened="events.opened"
    @before-close="events.beforeClose"
    @closed="events.closed"
    @cancel="events.cancel"
    @close="events.close($event.currentTarget as HTMLDialogElement)"
  >
    <template #default="{ close }">
      <ModalContent name="d" :close="close" />
    </template>
  </VueFinalDialog>
</template>
