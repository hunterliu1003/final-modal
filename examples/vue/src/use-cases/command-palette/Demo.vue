<script setup lang="ts">
import type { Command, CommandGroup } from './commands'
import type { Sorting, Theme } from './demo'
import { useModal } from '@final-modal/vue'
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { artImage, artworks } from '../../art'
import CommandPalette from './CommandPalette.vue'
import { commandsFor, shortcut, sortings, sortWorks } from './demo'
import './demo.css'

const works = ref(artworks)
const sorting = ref<Sorting>('title')
const selected = ref<string>()
const title = computed(() => works.value.find(({ slug }) => slug === selected.value)?.title)

const groups = shallowRef<CommandGroup[]>([])
const palette = useModal({
  component: CommandPalette,
  attrs: { placeholder: 'Search or run a command', groups, onRun: run },
})

/** It keeps the commands that it opens with: those for another work would show while it leaves. */
function open() {
  groups.value = commandsFor(selected.value)
  palette.open()
}

function run({ id, label }: Command) {
  const [action, value] = id.split(':')
  if (action === 'select') {
    selected.value = value
    say(`Selected ${label}`)
  }
  else if (action === 'sort') {
    sorting.value = value as Sorting
    say(`Sorted by ${label.toLowerCase()}`)
  }
  else if (action === 'theme') {
    document.documentElement.dataset.theme = value as Theme
    say(`Theme: ${label.toLowerCase()}`)
  }
  else if (action === 'move') {
    works.value.find(({ slug }) => slug === selected.value)!.room = value!
    say(`Moved ${title.value} to ${label}`)
  }
  else if (action === 'favorite') {
    say(`Added ${title.value} to favorites`)
  }
}

const message = ref('')
const said = ref(0)
let timer: ReturnType<typeof setTimeout>

function say(text: string) {
  message.value = text
  said.value++
  clearTimeout(timer)
  timer = setTimeout(() => message.value = '', 4000)
}

function onKeydown(event: KeyboardEvent) {
  if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey) {
    event.preventDefault()
    open()
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  clearTimeout(timer)
})
</script>

<template>
  <div class="collection">
    <header class="collection__bar">
      <span class="collection__name">Atrium</span>
      <button type="button" class="collection__search" @click="open">
        <i class="icon icon--search" />
        <span>Search the collection</span>
        <kbd class="kbd">{{ shortcut }}</kbd>
      </button>
    </header>

    <main>
      <div class="collection__title">
        <h1>Collection</h1>
        <span class="muted">{{ works.length }} works, by {{ sortings[sorting].toLowerCase() }}</span>
      </div>
      <ul class="collection__works">
        <li v-for="work in sortWorks(works, sorting)" :key="work.slug">
          <button :id="work.slug" type="button" class="collection__work" :aria-pressed="work.slug === selected" @click="selected = work.slug">
            <img :src="artImage(work.slug)" alt="" :style="{ background: work.color }">
            <span class="work-title">{{ work.title }}</span>
            <span>{{ work.artist }}</span>
            <span class="muted">{{ work.room }}</span>
          </button>
        </li>
      </ul>
    </main>

    <div class="collection__status" role="status">
      <!-- A new element for each: that is how the same text is said once more. -->
      <p v-if="message" :key="said" class="collection__message">
        {{ message }}
      </p>
    </div>
  </div>
</template>
