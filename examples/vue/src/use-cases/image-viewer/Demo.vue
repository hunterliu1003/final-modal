<script setup lang="ts">
import { ref } from 'vue'
import { thumbnail, works } from './demo'
import ImageViewer from './ImageViewer.vue'
import './demo.css'

const open = ref(false)
const index = ref(0)

function show(next: number) {
  index.value = next
  open.value = true
}
</script>

<template>
  <main class="room">
    <header class="room__text">
      <p class="room__museum">
        Atrium
      </p>
      <h1>Weather</h1>
      <p class="room__intro">
        Wind over Suruga, rain on Shin-Ōhashi Bridge, the heat of a harvest, and a few rooms to wait it out.
      </p>
    </header>
    <ul class="room__wall">
      <li v-for="(work, i) in works" :key="work.slug" :style="{ '--ratio': work.width / work.height }">
        <button :id="work.slug" type="button" @click="show(i)">
          <img :src="work.small" :alt="work.title" :width="work.width" :height="work.height" :style="{ background: work.color }" draggable="false">
        </button>
      </li>
    </ul>
  </main>

  <ImageViewer v-slot="{ image: work }" v-model="open" v-model:index="index" :images="works" :thumbnail>
    <h2 class="work-title label__title">
      {{ work.title }}
    </h2>
    <p class="label__artist">
      <b>{{ work.artist }}</b>, <span>{{ work.date }}</span>
    </p>
    <p class="label__about">
      {{ work.medium }}<br>{{ work.size }}
    </p>
    <p class="label__note">
      {{ work.note }}
    </p>
  </ImageViewer>
</template>
