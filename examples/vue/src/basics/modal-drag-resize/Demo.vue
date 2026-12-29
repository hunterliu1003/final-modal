<script setup lang="ts">
import { VueFinalModal } from '@final-modal/vue'
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import { makeMovable } from './movable'
import './notes-window.css'

const works = [
  { title: 'Irises at Yatsuhashi', image: 'art/irises-at-yatsuhashi-1400.webp' },
  { title: 'Wheat Field with Cypresses', image: 'art/wheat-field-with-cypresses-1400.webp' },
  { title: 'The Harvesters', image: 'art/harvesters-1400.webp' },
]
const index = ref(0)
const work = computed(() => works[index.value % works.length]!)

const show = ref(false)
const place = ref({ x: 24, y: 24 })
const notes = ref('')

const opener = useTemplateRef('opener')
const bar = useTemplateRef('bar')
const field = useTemplateRef('field')

onMounted(() => {
  onBeforeUnmount(makeMovable(bar.value!, next => place.value = next))
})
</script>

<template>
  <main class="stage">
    <img class="work" :src="work.image" alt="">
    <h1 class="work-title">
      {{ work.title }}
    </h1>
    <div class="work__buttons">
      <button ref="opener" type="button" class="button" :aria-pressed="show" @click="show = !show">
        <i class="icon icon--sticky-note" />Notes
      </button>
      <button type="button" class="button" @click="index++">
        Next work
      </button>
    </div>
  </main>

  <!-- Without a focus trap, the focus is yours to move. -->
  <VueFinalModal
    v-model="show"
    display-directive="show"
    background="interactive"
    :focus-trap="false"
    :lock-scroll="false"
    hide-overlay
    content-class="notes__content"
    content-transition="notes"
    :content-style="{ '--x': `${place.x}px`, '--y': `${place.y}px` }"
    aria-label="Notes"
    @opened="field!.focus()"
    @closed="opener!.focus()"
  >
    <!-- Without a tabindex, Safari gives a button that is pressed no focus. The arrow keys need it. -->
    <button ref="bar" type="button" tabindex="0" class="notes__bar" aria-label="Notes, move with the arrow keys">
      Notes
    </button>
    <button type="button" class="icon-button" aria-label="Close" @click="show = false">
      <i class="icon icon--x" />
    </button>
    <textarea ref="field" v-model="notes" aria-label="Your notes" placeholder="What do you see?" />
  </VueFinalModal>
</template>
