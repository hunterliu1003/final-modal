<script setup lang="ts">
import type { Name } from '../../../shared/fixture'
import { useFixture } from './fixture'
import NamedDialog from './NamedDialog.vue'
import NamedModal from './NamedModal.vue'
import { NodeList } from './NodeList'

const { name } = defineProps<{ name: Name, close: () => void, text?: string }>()
const { fixture } = useFixture()
const { inside, dialogInside } = fixture.config
</script>

<template>
  <NodeList :nodes="fixture.content(name, text)" :close="close" />
  <NamedModal v-if="name === 'a' && inside === 'b-in-a'" name="b" />
  <NamedDialog v-if="name === 'd' && inside === 'e-in-d'" name="e" />
  <NamedDialog v-if="name === 'a' && dialogInside" name="d" />
</template>
