<script setup lang="ts">
import { VueFinalModal } from '@final-modal/vue'
import { ref } from 'vue'
import { work } from './wall-text'
import './wall-text.css'

const show = ref(false)
</script>

<template>
  <main class="stage">
    <h1 class="work-title">
      {{ work.title }}
    </h1>
    <p>{{ work.label }}</p>
    <button type="button" class="button" @click="show = true">
      Read the wall text
    </button>
  </main>

  <VueFinalModal
    v-model="show"
    content-class="wall-text"
    content-transition="wall-text"
    hide-overlay
    aria-labelledby="wall-text-title"
  >
    <img :src="work.image" :alt="work.alt">
    <div class="wall-text__text">
      <h2 id="wall-text-title" class="work-title">
        {{ work.title }}
      </h2>
      <p class="muted">
        {{ work.label }}
      </p>
      <p v-for="paragraph in work.text" :key="paragraph">
        {{ paragraph }}
      </p>
    </div>
    <button type="button" class="icon-button" aria-label="Close" @click="show = false">
      <i class="icon icon--x" />
    </button>
  </VueFinalModal>
</template>
