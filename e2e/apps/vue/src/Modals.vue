<script setup lang="ts">
import { useModal, useVfm } from '@final-modal/vue'
import { computed, nextTick, onMounted, watch } from 'vue'
import BoundModal from './BoundModal.vue'
import { attrsOf, useFixture } from './fixture'
import HandleModal from './HandleModal.vue'
import NamedDialog from './NamedDialog.vue'
import NamedModal from './NamedModal.vue'
import { NodeList } from './NodeList'
import OwnDialog from './OwnDialog.vue'

const { fixture, state } = useFixture()
const { place, inside, dialogInside, manager, bindsOpen } = fixture.config

function useHandle(name: 'h' | 'k') {
  const events = fixture.events(name)
  const modal = useModal({
    component: bindsOpen ? BoundModal : HandleModal,
    keepAlive: name === 'k',
    defaultModelValue: state.value.props[name].defaultOpen,
    attrs: computed(() => {
      const props = state.value.props[name]
      return { ...attrsOf(fixture, name, props), name, 'banner': props.swipeBanner, 'text': props.text, 'onUpdate:modelValue': events.changeOnly }
    }),
  })
  watch(modal.status, events.status, { flush: 'sync' })
  return { open: modal.open, close: modal.close, destroy: modal.destroy, status: () => modal.status.value }
}

const handles = { h: useHandle('h'), k: useHandle('k') }
const own = fixture.events('l')
const vfm = manager === false ? undefined : useVfm()

onMounted(() => fixture.connect({
  open: id => vfm!.open(id),
  close: id => vfm!.close(id),
  toggle: (id, show) => vfm!.toggle(id, show),
  closeAll: () => vfm!.closeAll(),
  opened: () => vfm!.openedModals.map(modal => ({ modalId: modal.value.modalId.value, status: modal.value.status.value, close: () => modal.value.toggle(false) })),
  handles,
  rendered: () => nextTick(),
}))
</script>

<template>
  <template v-if="!place">
    <NamedModal name="a" />
    <NamedModal v-if="inside !== 'b-in-a'" name="b" />
  </template>
  <NamedModal name="c" />
  <NamedDialog v-if="!dialogInside" name="d" />
  <NamedDialog v-if="inside !== 'e-in-d'" name="e" />
  <OwnDialog
    id="l"
    :model-value="state.shows.l"
    @update:model-value="own.change"
    @before-open="own.beforeOpen"
    @opened="own.opened"
    @before-close="own.beforeClose"
    @closed="own.closed"
  >
    <template #default="{ close }">
      <NodeList :nodes="fixture.content('l')" :close="close" />
    </template>
  </OwnDialog>
</template>
