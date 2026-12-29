<script setup lang="ts">
import { SITES } from '~~/sites'

const { hub, ...frameworks } = SITES
</script>

<template>
  <ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    <li v-for="({ framework, icon, url }, name) in frameworks" :key="name">
      <NuxtLink
        :to="url"
        class="flex items-center gap-4 rounded-2xl border border-default p-5 transition-colors hover:border-accented hover:bg-elevated/50 focus-visible:outline-2 focus-visible:outline-primary"
      >
        <UIcon :name="icon" class="size-8 shrink-0 text-highlighted" />
        <span class="min-w-0">
          <span class="block text-lg font-semibold text-highlighted">{{ framework }}</span>
          <span class="block truncate font-mono text-sm text-muted">@final-modal/{{ name }}</span>
        </span>
        <UIcon name="i-lucide-arrow-right" class="ml-auto size-5 shrink-0 text-dimmed" />
      </NuxtLink>
    </li>
  </ul>
</template>
