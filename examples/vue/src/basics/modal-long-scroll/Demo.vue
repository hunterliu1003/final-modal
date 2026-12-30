<script setup lang="ts">
import { VueFinalModal } from '@final-modal/vue'
import { ref } from 'vue'
import { rules } from './rules'
import './visitor-rules.css'

const picture = 'art/harvesters-1400.webp'
const show = ref(false)
</script>

<template>
  <main class="stage">
    <h1>Before you come</h1>
    <p>Ten short rules keep the art safe, and the rooms pleasant.</p>
    <button type="button" class="button" @click="show = true">
      Visitor rules
    </button>
    <img class="rules__picture" :src="picture" alt="">
  </main>

  <VueFinalModal
    v-model="show"
    class="rules"
    overlay-class="rules__overlay"
    content-class="rules__content"
    overlay-transition="rules"
    content-transition="rules"
    :focus-trap="{ initialFocus: '.rules__text' }"
    aria-labelledby="rules-title"
  >
    <div class="rules__header">
      <h2 id="rules-title">
        Visitor rules
      </h2>
      <button type="button" class="icon-button" aria-label="Close" @click="show = false">
        <i class="icon icon--x" />
      </button>
    </div>
    <!-- It has the focus, so the arrow keys scroll it. -->
    <div class="rules__text" tabindex="0" role="region" aria-labelledby="rules-title">
      <ol>
        <li v-for="{ title, text } in rules" :key="title">
          <h3>{{ title }}</h3>
          <p>{{ text }}</p>
        </li>
      </ol>
    </div>
    <div class="rules__footer">
      <button type="button" class="button button--primary" @click="show = false">
        Got it
      </button>
    </div>
  </VueFinalModal>
</template>
