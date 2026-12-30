<script setup lang="ts">
import type { Platform } from '~~/sites'
import { SITES } from '~~/sites'
import { pages } from '#build/site-pages.mjs'

/** Where the cards lead to on the site of each framework that has the page. */
const { page = '/' } = defineProps<{ page?: string }>()

const { hub, ...frameworks } = SITES
const names = (Object.keys(frameworks) as Platform[]).filter(name => pages[name].includes(page))
</script>

<template>
  <div class="@container">
    <ul class="grid gap-4 @lg:grid-cols-2 @4xl:grid-cols-3">
      <li v-for="name in names" :key="name">
        <NuxtLink
          :to="frameworks[name].url + page"
          class="flex items-center gap-4 rounded-2xl border border-default p-5 transition-colors hover:border-accented hover:bg-elevated/50 focus-visible:outline-2 focus-visible:outline-primary"
        >
          <UIcon :name="frameworks[name].icon" class="size-8 shrink-0 text-highlighted" />
          <span class="min-w-0">
            <span class="block text-lg font-semibold text-highlighted">{{ frameworks[name].framework }}</span>
            <span class="block truncate font-mono text-sm text-muted">@final-modal/{{ name }}</span>
          </span>
          <UIcon name="i-lucide-arrow-right" class="ml-auto size-5 shrink-0 text-dimmed" />
        </NuxtLink>
      </li>
    </ul>
  </div>
</template>
