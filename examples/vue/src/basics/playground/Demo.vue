<script setup lang="ts">
import { VueFinalModal } from '@final-modal/vue'
import { ref } from 'vue'
import { choices, initial, switches } from './options'
import './playground.css'

const works = ['wheat-field-with-cypresses', 'great-wave', 'harvesters']

const show = ref(false)
const showAnother = ref(false)
const options = ref({ ...initial })
</script>

<template>
  <main class="stage playground">
    <div class="playground__text">
      <h1>Try the options</h1>
      <p>They are in the modal itself, so you see at once what each of them does.</p>
      <button type="button" class="button" @click="show = !show">
        {{ show ? 'Close the modal' : 'Open the modal' }}
      </button>
    </div>
    <img v-for="work in works" :key="work" :src="`art/${work}-1400.webp`" alt="">
  </main>

  <VueFinalModal
    v-model="show"
    v-bind="options"
    :focus-trap="options.focusTrap && {}"
    class="options"
    overlay-class="options__overlay"
    content-class="options__content"
    aria-labelledby="options-title"
  >
    <h2 id="options-title">
      Options
    </h2>
    <div class="options__list">
      <label v-for="name in switches" :key="name">
        {{ name }}
        <input v-model="options[name]" type="checkbox" class="checkbox icon--check">
      </label>
      <label v-for="(values, name) in choices" :key="name">
        {{ name }}
        <select v-model="options[name]">
          <option v-for="value in values" :key="value" :value>
            {{ value }}
          </option>
        </select>
      </label>
    </div>
    <div class="options__buttons">
      <button type="button" class="button" @click="options = { ...initial }">
        Reset
      </button>
      <button type="button" class="button" @click="showAnother = true">
        Open another
      </button>
      <button type="button" class="button button--primary" @click="show = false">
        Close
      </button>
    </div>
    <template #swipe-banner>
      <div class="options__banner">
        Swipe from here
      </div>
    </template>
  </VueFinalModal>

  <VueFinalModal
    v-model="showAnother"
    class="options"
    overlay-class="options__overlay"
    content-class="options__content options__content--small"
    overlay-transition="vfm-fade"
    content-transition="vfm-fade"
    aria-labelledby="another-title"
  >
    <h2 id="another-title">
      Another modal
    </h2>
    <p>The one below keeps its overlay when overlayBehavior is persist.</p>
    <div class="options__buttons">
      <button type="button" class="button button--primary" @click="showAnother = false">
        Close
      </button>
    </div>
  </VueFinalModal>
</template>
