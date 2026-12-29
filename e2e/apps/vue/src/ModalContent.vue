<script setup lang="ts">
import type { Name } from '../../../shared/fixture'
import { useFixture } from './fixture'
import NamedDialog from './NamedDialog.vue'
import NamedModal from './NamedModal.vue'
import { NodeList } from './NodeList'

const { name } = defineProps<{ name: Name, close: () => void }>()
const { fixture } = useFixture()
const { inside, dialogInside } = fixture.config
</script>

<template>
  <NodeList :nodes="fixture.content(name)" :close="close" />
  <NamedModal v-if="name === 'a' && inside" name="b" />
  <NamedDialog v-if="name === 'a' && dialogInside" />
</template>
