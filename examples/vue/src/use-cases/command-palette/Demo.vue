<script setup lang="ts">
import type { Command } from './commands'
import type { Sorting, Theme } from './demo'
import { useModal } from '@final-modal/vue'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { artImage, artworks } from '../../art'
import CommandPalette from './CommandPalette.vue'
import { commandsFor, sortings, sortWorks } from './demo'
import './demo.css'

const works = ref(artworks)
const sorting = ref<Sorting>('title')
const selected = ref<string>()
const message = ref('')
const title = computed(() => works.value.find(({ slug }) => slug === selected.value)?.title)

const palette = useModal({
  component: CommandPalette,
  attrs: {
    placeholder: 'Search the collection or run a command',
    groups: computed(() => commandsFor(selected.value)),
    onRun: run,
  },
})

function run({ id }: Command) {
  const [action, value] = id.split(':')
  if (action === 'select') {
    selected.value = value
    document.getElementById(value!)?.scrollIntoView({ block: 'center' })
    message.value = `Selected ${title.value}`
  }
  else if (action === 'sort') {
    sorting.value = value as Sorting
    message.value = `Sorted by ${sortings[sorting.value].toLowerCase()}`
  }
  else if (action === 'theme') {
    document.documentElement.dataset.theme = value as Theme
  }
  else if (action === 'move') {
    works.value.find(({ slug }) => slug === selected.value)!.room = value!
    message.value = `Moved ${title.value} to ${value}`
  }
  else if (action === 'favorite') {
    message.value = `Added ${title.value} to favorites`
  }
}

function onKeydown(event: KeyboardEvent) {
  if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
    event.preventDefault()
    palette.open()
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div class="collection">
    <header class="collection__bar">
      <span class="collection__name">Atrium</span>
      <button type="button" class="collection__search" @click="palette.open()">
        <i class="icon icon--search" />
        <span>Search the collection</span>
        <kbd class="kbd">⌘K</kbd>
      </button>
    </header>

    <main>
      <div class="collection__title">
        <h1>Collection</h1>
        <span class="muted">{{ works.length }} works, by {{ sortings[sorting].toLowerCase() }}</span>
      </div>
      <ul class="collection__works">
        <li v-for="work in sortWorks(works, sorting)" :id="work.slug" :key="work.slug">
          <button type="button" class="collection__work" :aria-pressed="work.slug === selected" @click="selected = work.slug">
            <img :src="artImage(work.slug)" alt="" :style="{ background: work.color }">
            <span class="work-title">{{ work.title }}</span>
            <span>{{ work.artist }}</span>
            <span class="muted">{{ work.room }}</span>
          </button>
        </li>
      </ul>
    </main>
    <p :key="message" class="collection__message" role="status" v-text="message" />
  </div>
</template>
