<script setup lang="ts">
import { VueFinalDialog } from '@final-modal/vue'
import { useFixture } from './fixture'
import ModalContent from './ModalContent.vue'

const { name } = defineProps<{ name: 'd' | 'e' }>()
const { fixture, state } = useFixture()
const events = fixture.events(name)
</script>

<template>
  <VueFinalDialog
    v-if="state.mounted[name]"
    :id="name"
    v-bind="{ ...state.props[name].attributes, closedby: state.props[name].closedby }"
    :model-value="state.shows[name]"
    :modal-id="state.props[name].modalId"
    :modal="state.props[name].modal ?? true"
    :lock-scroll="state.props[name].lockScroll"
    @update:model-value="events.change"
    @before-open="events.beforeOpen"
    @opened="events.opened"
    @before-close="events.beforeClose"
    @closed="events.closed"
    @cancel="events.cancel"
    @close="events.close($event.currentTarget as HTMLDialogElement)"
  >
    <template #default="{ close }">
      <ModalContent :name="name" :close="close" />
    </template>
  </VueFinalDialog>
</template>
