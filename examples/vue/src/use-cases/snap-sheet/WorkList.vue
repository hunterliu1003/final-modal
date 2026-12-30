<script setup lang="ts">
import type { Artwork } from '../../art'
import { artImage } from '../../art'

defineProps<{
  groups: { room: string, works: Artwork[] }[]
}>()

const emit = defineEmits<{ choose: [work: Artwork] }>()
</script>

<template>
  <section v-for="{ room, works } in groups" :key="room" class="works" :aria-label="room">
    <h3 v-if="groups.length > 1" class="works__room">
      {{ room }}
    </h3>
    <ul>
      <li v-for="work in works" :key="work.slug">
        <button :id="`work-${work.slug}`" type="button" class="works__work" @click="emit('choose', work)">
          <img :src="artImage(work.slug)" alt="" :style="{ background: work.color }">
          <span>
            <span class="work-title">{{ work.title }}</span>
            <span class="muted">{{ work.artist }}</span>
          </span>
        </button>
      </li>
    </ul>
  </section>
</template>
