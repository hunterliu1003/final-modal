<script setup lang="ts">
import { SITES } from '~~/sites'
import { examples } from '../../../../examples/shared/src/examples'

const { names } = defineProps<{
  /** Some of them, by name and separated by spaces: all without it. */
  names?: string
}>()

/** The site that leads to the others has no use cases of its own. */
const base = useRuntimeConfig().public.fmSite === 'hub' ? SITES.vue.url : ''
/** The last one is in an app of its own, with a router. */
const useCases = [...examples, { slug: 'artwork-page', title: 'Detail page with an address', description: 'Back closes it, Forward opens it, and a link leads straight to it.' }]
const shown = names ? names.split(' ').map(name => useCases.find(({ slug }) => slug === name)!) : useCases
</script>

<template>
  <div class="not-prose my-8 grid gap-x-8 gap-y-12 md:grid-cols-2">
    <UseCaseCard
      v-for="{ slug, title, description } in shown"
      :key="slug"
      :name="slug"
      :title="title"
      :description="description"
      :to="`${base}/use-cases/${slug}`"
      :heading="names ? 'h3' : 'h2'"
    />
  </div>
</template>
