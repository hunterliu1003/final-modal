<script setup lang="ts">
import type { Artwork } from '../../art'
import { artImage } from '../../art'
import { count, worksIn } from './demo'
import { depthOf, drawing, places, rooms, spotOf, viewBox, wayTo } from './plan'

const { room, work } = defineProps<{
  room: string | undefined
  work: Artwork | undefined
}>()

const emit = defineEmits<{
  room: [name: string]
  work: [work: Artwork]
}>()
</script>

<template>
  <div class="plan" role="group" aria-label="Floor plan" :style="{ '--focus': room ? depthOf(room) : 0 }">
    <svg class="plan__drawing" :viewBox aria-hidden="true">
      <path v-for="(d, part) in drawing" :key="part" :class="`plan__${part}`" :d />
    </svg>
    <svg v-if="work" :key="work.slug" class="plan__drawing plan__way" :viewBox aria-hidden="true">
      <path pathLength="1" :d="wayTo(work.slug, work.room)" />
      <path pathLength="1" :d="wayTo(work.slug, work.room)" />
    </svg>
    <span v-for="{ name, x, y } in places" :key="name" class="plan__place" :style="{ '--x': x, '--y': y }">{{ name }}</span>
    <template v-for="{ name, x, y, width, height } in rooms" :key="name">
      <button
        type="button"
        class="plan__room"
        :style="{ '--x': x, '--y': y, '--width': width, '--height': height }"
        :aria-label="`${name}, ${count(worksIn(name))}`"
        :aria-pressed="name === room"
        @click="emit('room', name)"
      >
        {{ name }}
      </button>
      <button
        v-for="spot in worksIn(name)"
        :key="spot.slug"
        type="button"
        class="plan__spot"
        :style="{ '--x': spotOf(spot.slug)[0], '--y': spotOf(spot.slug)[1] }"
        :aria-label="`${spot.title}, ${spot.artist}`"
        :aria-current="spot.slug === work?.slug"
        @click="emit('work', spot)"
      >
        <img :src="artImage(spot.slug)" alt="" :style="{ background: spot.color }">
      </button>
    </template>
  </div>
</template>
