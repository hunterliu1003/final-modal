<script setup lang="ts">
import { VueFinalModal } from '@final-modal/vue'
import { computed, ref } from 'vue'
import { periods, places, works } from './works'
import './filter-sheet.css'

const show = ref(false)
const period = ref('')
const place = ref('')

const found = computed(() => {
  const { length } = works.filter(work => (!period.value || work.period === period.value) && (!place.value || work.place === place.value))
  return length === 1 ? '1 work' : `${length} works`
})
</script>

<template>
  <main class="stage">
    <h1>{{ found }}</h1>
    <p>{{ period || 'Any time' }}, {{ place || 'anywhere' }}</p>
    <button type="button" class="button" @click="show = true">
      <i class="icon icon--filter" />Filter
    </button>
  </main>

  <VueFinalModal
    v-model="show"
    class="filter"
    overlay-class="filter__overlay"
    content-class="filter__content"
    overlay-transition="filter"
    content-transition="filter"
    swipe-to-close="down"
    aria-labelledby="filter-title"
  >
    <div class="filter__handle" />
    <h2 id="filter-title">
      Filter
    </h2>
    <div class="filter__options">
      <fieldset>
        <legend>Period</legend>
        <div>
          <label v-for="option in ['', ...periods]" :key="option">
            <input v-model="period" type="radio" name="period" :value="option">{{ option || 'Any time' }}
          </label>
        </div>
      </fieldset>
      <fieldset>
        <legend>Place</legend>
        <div>
          <label v-for="option in ['', ...places]" :key="option">
            <input v-model="place" type="radio" name="place" :value="option">{{ option || 'Anywhere' }}
          </label>
        </div>
      </fieldset>
    </div>
    <button type="button" class="button button--primary" @click="show = false">
      Show {{ found }}
    </button>
  </VueFinalModal>
</template>
