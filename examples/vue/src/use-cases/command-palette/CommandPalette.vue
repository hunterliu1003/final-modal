<script setup lang="ts">
import type { Command, CommandGroup } from './commands'
import { VueFinalModal } from '@final-modal/vue'
import CommandList from './CommandList.vue'
import './command-palette.css'

const { groups, placeholder = 'Search or run a command' } = defineProps<{
  groups: CommandGroup[]
  placeholder?: string
}>()

const emit = defineEmits<{ run: [command: Command] }>()
</script>

<template>
  <VueFinalModal
    v-slot="{ close }"
    class="palette"
    overlay-class="palette__overlay"
    content-class="palette__content"
    content-transition="palette"
    aria-label="Command palette"
  >
    <CommandList :groups :placeholder @run="emit('run', $event); close()" />
  </VueFinalModal>
</template>
