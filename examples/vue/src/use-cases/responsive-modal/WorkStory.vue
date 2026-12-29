<script setup lang="ts">
import { hunt, mysteries } from './demo'
</script>

<template>
  <div class="story">
    <ol>
      <li v-for="{ title, text } in hunt" :key="title">
        <h3 class="work-title">
          {{ title }}
        </h3>
        <p>{{ text }}</p>
      </li>
    </ol>
    <div v-for="{ title, text } in mysteries" :key="title">
      <h3>{{ title }}</h3>
      <p>{{ text }}</p>
    </div>
  </div>
</template>
