<script setup lang="ts">
import type { Command, CommandGroup } from './commands'
import { computed, onBeforeUnmount, onMounted, ref, useId, useTemplateRef, watch } from 'vue'
import { autoHeight } from '../../lib/auto-height'
import { search } from './commands'

const { groups, placeholder } = defineProps<{
  groups: CommandGroup[]
  placeholder: string
}>()

const emit = defineEmits<{ run: [command: Command] }>()

const id = useId()
const input = useTemplateRef('input')
const results = useTemplateRef('results')
const content = useTemplateRef('content')
const list = useTemplateRef('list')

/** The commands whose children are shown, from the outermost to the innermost. */
const path = ref<Command[]>([])
const direction = ref<'forward' | 'back'>('forward')
const query = ref('')
const found = computed(() => search(path.value.at(-1)?.children ?? groups, query.value))
const commands = computed(() => found.value.flatMap(group => group.commands))

const active = ref(0)
watch(commands, () => {
  active.value = 0
  list.value!.scrollTop = 0
})

function move(step: number) {
  active.value = (active.value + step + commands.value.length) % commands.value.length
  document.getElementById(`${id}-${active.value}`)?.scrollIntoView({ block: 'nearest' })
}

function onMousemove({ movementX, movementY }: MouseEvent, command: Command) {
  /** In WebKit it also comes, without any movement, for what the list scrolls under the mouse. */
  if (movementX || movementY)
    active.value = commands.value.indexOf(command)
}

function choose(command: Command) {
  if (!command.children) {
    emit('run', command)
    return
  }
  path.value.push(command)
  direction.value = 'forward'
  query.value = ''
}

function back() {
  path.value.pop()
  direction.value = 'back'
  query.value = ''
  input.value!.focus()
}

function onKeydown(event: KeyboardEvent) {
  /** The keys of an input method: in Safari, the one that ends the word comes after the composition, and only its code tells. */
  if (event.isComposing || event.keyCode === 229)
    return
  if (event.key === 'ArrowDown' && commands.value.length)
    move(1)
  else if (event.key === 'ArrowUp' && commands.value.length)
    move(-1)
  /** A key held down for a little too long is not for what it has just opened. */
  else if (event.repeat)
    return
  else if (event.key === 'Enter' && commands.value.length)
    choose(commands.value[active.value]!)
  else if (path.value.length && (event.key === 'Escape' || (event.key === 'Backspace' && !query.value)))
    back()
  else
    return
  event.preventDefault()
  /** Esc leaves a submenu before it closes the modal. */
  event.stopPropagation()
}

let stopAutoHeight: () => void
onMounted(() => {
  input.value!.focus()
  stopAutoHeight = autoHeight(results.value!, content.value!)
})
onBeforeUnmount(() => stopAutoHeight())
</script>

<template>
  <div class="palette__search">
    <button v-if="path.length" type="button" class="palette__path" :aria-label="`Back from ${path.at(-1)!.label}`" @click="back">
      <i class="icon icon--chevron-left" />{{ path.at(-1)!.label }}
    </button>
    <i v-else class="icon icon--search" />
    <input
      ref="input"
      v-model="query"
      type="text"
      role="combobox"
      aria-expanded="true"
      aria-autocomplete="list"
      :aria-controls="id"
      :aria-activedescendant="commands.length ? `${id}-${active}` : undefined"
      :aria-label="placeholder"
      :placeholder="path.length ? 'Search' : placeholder"
      autocomplete="off"
      spellcheck="false"
      enterkeyhint="go"
      @keydown="onKeydown"
    >
  </div>

  <!-- The mouse does not take the focus from the search field. -->
  <div ref="results" class="palette__results" @mousedown.prevent>
    <div ref="content">
      <div :id="id" :key="path.length" ref="list" class="palette__list" role="listbox" aria-label="Commands" :data-direction="direction">
        <div v-for="(group, index) in found" :key="index" role="group" :aria-label="group.label">
          <div class="palette__label" aria-hidden="true">
            {{ group.label }}
          </div>
          <div
            v-for="command in group.commands"
            :id="`${id}-${commands.indexOf(command)}`"
            :key="command.id"
            class="palette__command"
            role="option"
            :aria-selected="commands[active] === command"
            @mousemove="onMousemove($event, command)"
            @click="choose(command)"
          >
            <img v-if="command.image" :src="command.image" alt="">
            <i v-else class="icon" :class="`icon--${command.icon}`" />
            <span class="palette__name">{{ command.label }}</span>
            <span v-if="command.hint" class="palette__hint">{{ command.hint }}</span>
            <i v-if="command.children" class="icon icon--chevron-right" />
          </div>
        </div>
      </div>
      <div v-if="!commands.length" class="palette__empty">
        Nothing matches “{{ query }}”
      </div>
    </div>
  </div>

  <div class="palette__keys" aria-hidden="true">
    <span><kbd class="kbd">↑</kbd><kbd class="kbd">↓</kbd> to move</span>
    <span><kbd class="kbd">↵</kbd> to run</span>
    <span><kbd class="kbd">esc</kbd> {{ path.length ? 'to go back' : 'to close' }}</span>
  </div>
  <span class="visually-hidden" role="status">{{ commands.length === 1 ? '1 result' : `${commands.length} results` }}</span>
</template>
