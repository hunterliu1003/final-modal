<script setup lang="ts">
import type { Name } from '../../../shared/fixture'
import { VueFinalModal } from '@final-modal/vue'
import { attrsOf, useFixture } from './fixture'
import ModalContent from './ModalContent.vue'

defineProps<{ name: Name }>()
const { fixture, state } = useFixture()
</script>

<template>
  <VueFinalModal v-if="state.mounted[name]" :model-value="state.shows[name]" v-bind="attrsOf(fixture, name, state.props[name])">
    <template #default="{ close }">
      <ModalContent :name="name" :close="close" :text="state.props[name].text" />
    </template>
    <template v-if="state.props[name].swipeBanner" #swipe-banner>
      <div id="banner" />
    </template>
  </VueFinalModal>
</template>
