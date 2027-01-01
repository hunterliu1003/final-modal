<script setup lang="ts">
const { data: pages } = await useAsyncData('basic-examples', () => queryCollection('docs').where('navigation', 'LIKE', '%"basic":true%').select('path', 'title', 'description').all())
</script>

<template>
  <ul class="not-prose my-6 grid gap-x-8 gap-y-6 sm:grid-cols-2">
    <li v-for="page in pages" :key="page.path">
      <NuxtLink :to="page.path" class="font-semibold text-highlighted hover:text-primary">
        {{ page.title }}
      </NuxtLink>
      <p class="mt-1 text-sm text-muted">
        {{ page.description }}
      </p>
    </li>
  </ul>
</template>
