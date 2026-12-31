<script setup lang="ts">
import type { Command, CommandGroup } from './commands'
import { VueFinalModal } from '@final-modal/vue'
import CommandList from './CommandList.vue'
import './command-palette.css'

defineProps<{
  groups: CommandGroup[]
  placeholder: string
}>()

const emit = defineEmits<{ run: [command: Command] }>()

let goesTo: string | undefined

function run(command: Command) {
  goesTo = command.goesTo
  emit('run', command)
}

/** Only what a command goes to is brought into view: when the focus comes back, the page stays where it is. */
function setReturnFocus(previous: HTMLElement | SVGElement) {
  const goal = goesTo && document.getElementById(goesTo)
  if (!goal)
    return previous
  goal.scrollIntoView({ block: 'nearest' })
  return goal
}
</script>

<template>
  <VueFinalModal
    v-slot="{ close }"
    class="palette"
    overlay-class="palette__overlay"
    content-class="palette__content"
    content-transition="palette"
    :focus-trap="{ initialFocus: 'input', preventScroll: true, setReturnFocus }"
    aria-label="Command palette"
    @before-open="goesTo = undefined"
  >
    <CommandList :groups :placeholder @run="run($event); close()" />
  </VueFinalModal>
</template>
