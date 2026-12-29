<script setup lang="ts">
import { VueFinalModal } from '@final-modal/vue'
import { computed, ref } from 'vue'
import { artImage, artwork } from '../art'
import { visit } from '../visit'
import { openWork } from '../work'
import './visit.css'

const isOpen = ref(false)
/** In the order you walk by them. */
const works = computed(() => visit.value.map(artwork).sort((a, b) => a.room.localeCompare(b.room)))
</script>

<template>
  <button type="button" class="button" @click="isOpen = true">
    My visit
    <span class="count">{{ visit.length }}</span>
  </button>

  <VueFinalModal
    v-model="isOpen"
    class="visit-modal"
    content-class="visit"
    content-transition="vfm-slide-right"
    overlay-class="scrim"
    overlay-transition="vfm-fade"
    swipe-to-close="right"
    aria-labelledby="visit-title"
  >
    <div class="visit__header">
      <h2 id="visit-title">
        My visit
      </h2>
      <span class="tag">Vue</span>
      <button type="button" class="icon-button" aria-label="Close" @click="isOpen = false">
        <span class="icon icon--x" />
      </button>
    </div>

    <p v-if="!works.length" class="visit__empty">
      Nothing here yet. Open a work and add it.
    </p>
    <template v-else>
      <ol>
        <li v-for="work in works" :key="work.slug">
          <button type="button" class="stop" @click="openWork(work.slug)">
            <img :src="artImage(work.slug)" :style="{ background: work.color }" alt="">
            <span>
              <span class="work-title">{{ work.title }}</span>
              <span class="muted">{{ work.room }}</span>
            </span>
          </button>
        </li>
      </ol>
      <p class="visit__time muted">
        Allow about {{ works.length * 10 }} minutes, and more for the ones you did not plan.
      </p>
    </template>
  </VueFinalModal>
</template>
