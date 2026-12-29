<script setup lang="ts">
import { ModalsContainer } from '@final-modal/vue'
import { defineAsyncComponent } from 'vue'
import { examples } from './examples'

const demos = import.meta.glob<{ default: object }>('./use-cases/*/Demo.vue')
const { slug } = examples.find(({ slug }) => slug === new URLSearchParams(location.search).get('example')) ?? {}
const Demo = slug && defineAsyncComponent(async () => (await demos[`./use-cases/${slug}/Demo.vue`]()).default)
</script>

<template>
  <component :is="Demo" v-if="Demo" />
  <main v-else class="index">
    <h1>Final Modal for Vue</h1>
    <ul>
      <li v-for="example in examples" :key="example.slug">
        <a :href="`?example=${example.slug}`">
          <strong>{{ example.title }}</strong>
          <span class="muted">{{ example.description }}</span>
        </a>
      </li>
    </ul>
  </main>
  <ModalsContainer />
</template>
