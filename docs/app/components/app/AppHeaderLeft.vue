<script setup lang="ts">
import type { Platform, Site } from '~~/sites'
import { pathIn } from '~~/modules/content/names'
import { OLDER_DOCS, SITES } from '~~/sites'
import { pages } from '#build/site-pages.mjs'

const route = useRoute()
const { fmSite } = useRuntimeConfig().public
const current = SITES[fmSite]

const { hub, ...platforms } = SITES
const frameworks = computed(() => (Object.keys(platforms) as Platform[]).map((site) => {
  const { framework, icon, url } = platforms[site]
  const path = pathIn(site, route.path, fmSite as Site)
  return { label: framework, icon, active: site === fmSite, to: url + (pages[site].includes(path) ? path : '') }
}))
const items = computed(() => [
  frameworks.value,
  ...(fmSite === 'vue' ? [[{ type: 'label', label: 'Older versions' }, ...OLDER_DOCS]] : []),
  ...(fmSite === 'hub' ? [] : [[{ label: 'All of Final Modal', icon: 'i-lucide-layout-grid', to: hub.url }]]),
])
</script>

<template>
  <NuxtLink to="/" :aria-label="current.title" class="shrink-0">
    <AppHeaderLogo />
  </NuxtLink>
  <UDropdownMenu :items="items" :content="{ align: 'start' }">
    <UButton
      class="min-w-0"
      color="neutral"
      variant="soft"
      size="sm"
      :icon="current.icon"
      :label="current.framework ?? 'Frameworks'"
      trailing-icon="i-lucide-chevron-down"
      :ui="{ leadingIcon: 'max-[23rem]:hidden' }"
    />
  </UDropdownMenu>
</template>
