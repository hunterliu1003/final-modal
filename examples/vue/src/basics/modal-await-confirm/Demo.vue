<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import { useConfirm } from './useConfirm'
import './your-list.css'

const works = ref([
  { title: 'Irises', artist: 'Vincent van Gogh', image: 'art/irises-640.webp' },
  { title: 'The Dance Class', artist: 'Edgar Degas', image: 'art/dance-class-640.webp' },
  { title: 'The Harvesters', artist: 'Pieter Bruegel the Elder', image: 'art/harvesters-640.webp' },
])
const heading = useTemplateRef('heading')
const confirm = useConfirm()

async function remove(title: string) {
  if (await confirm({
    title: `Remove ${title}?`,
    text: 'You can put it back at any time.',
    yes: 'Remove',
    no: 'Keep it',
    danger: true,
  })) {
    works.value = works.value.filter(work => work.title !== title)
    /** The button that had the focus is gone. */
    heading.value!.focus()
  }
}
</script>

<template>
  <main class="stage">
    <h1 ref="heading" tabindex="-1">
      Your list
    </h1>
    <ul class="your-list">
      <li v-for="{ title, artist, image } in works" :key="title">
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
    <p v-if="!works.length">
      There is nothing on it.
    </p>
  </main>
</template>
