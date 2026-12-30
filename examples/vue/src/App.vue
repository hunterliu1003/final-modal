<script setup lang="ts">
import { ModalsContainer } from '@final-modal/vue'
import { defineAsyncComponent } from 'vue'
import { basics } from './basics'
import { examples } from './examples'

const demos = import.meta.glob<{ default: object }>(['./use-cases/*/Demo.vue', './basics/*/Demo.vue'])
const slug = new URLSearchParams(location.search).get('example')
const load = Object.entries(demos).find(([path]) => path.endsWith(`/${slug}/Demo.vue`))?.[1]
const Demo = load && defineAsyncComponent(async () => (await load()).default)
</script>

<template>
  <component :is="Demo" v-if="Demo" />
  <main v-else class="index">
    <h1>Final Modal for Vue</h1>
    <ul>
      <li v-for="example in [...examples, ...basics]" :key="example.slug">
        <a :href="`?example=${example.slug}`">
          <strong>{{ example.title }}</strong>
          <span class="muted">{{ example.description }}</span>
        </a>
      </li>
    </ul>
  </main>
  <ModalsContainer />
</template>
