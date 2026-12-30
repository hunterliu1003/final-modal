<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import { useConfirm } from './useConfirm'
import './your-list.css'

const works = [
  { title: 'Irises', artist: 'Vincent van Gogh', image: 'art/irises-640.webp' },
  { title: 'The Dance Class', artist: 'Edgar Degas', image: 'art/dance-class-640.webp' },
  { title: 'The Harvesters', artist: 'Pieter Bruegel the Elder', image: 'art/harvesters-640.webp' },
]
const list = ref(works)
const status = ref('What you want to see on Friday')
const heading = useTemplateRef('heading')
const confirm = useConfirm()

/** The button that was pressed is gone after this, so the focus moves to the heading. */
function change(next: typeof works, news: string) {
  list.value = next
  status.value = news
  heading.value?.focus()
}

async function remove(title: string) {
  if (await confirm({
    title: `Remove ${title}?`,
    text: 'You can put it back at any time.',
    yes: 'Remove',
    no: 'Keep it',
    danger: true,
  })) {
    change(list.value.filter(work => work.title !== title), `${title} is off your list.`)
  }
  else {
    status.value = 'Your list stays as it is.'
  }
}
</script>

<template>
  <main class="stage">
    <h1 ref="heading" tabindex="-1">
      Your list
    </h1>
    <p role="status">
      {{ status }}
    </p>
    <ul class="your-list">
      <li v-for="{ title, artist, image } in list" :key="title">
        <img :src="image" alt="">
        <div>
          <div class="work-title">
            {{ title }}
          </div>
          <div class="muted">
            {{ artist }}
          </div>
        </div>
        <button type="button" class="icon-button" :aria-label="`Remove ${title}`" @click="remove(title)">
          <i class="icon icon--trash-2" />
        </button>
      </li>
    </ul>
    <button v-if="list.length < works.length" type="button" class="button" @click="change(works, 'Everything is back on your list.')">
      Put everything back
    </button>
  </main>
</template>
