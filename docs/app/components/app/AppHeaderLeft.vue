<script setup lang="ts">
import { OLDER_DOCS, SITES } from '~~/sites'
import { pages } from '#build/site-pages.mjs'

const route = useRoute()
const { fmSite } = useRuntimeConfig().public
const current = SITES[fmSite]

const frameworks = computed(() => Object.entries(SITES).filter(([site]) => site !== 'hub').map(([site, { framework, icon, url }]) => ({
  label: framework,
  icon,
  active: site === fmSite,
  /** The same page, where the framework has it. */
  to: url + (pages[site].includes(route.path) ? route.path : ''),
})))
const items = computed(() => [
  frameworks.value,
  ...(fmSite === 'vue' ? [[{ type: 'label', label: 'Older versions' }, ...OLDER_DOCS]] : []),
  ...(fmSite === 'hub' ? [] : [[{ label: 'All of Final Modal', icon: 'i-lucide-layout-grid', to: SITES.hub.url }]]),
])
</script>

<template>
  <NuxtLink to="/" :aria-label="current.title" class="shrink-0">
    <AppHeaderLogo />
  </NuxtLink>
  <UDropdownMenu :items="items" :content="{ align: 'start' }">
    <UButton
      color="neutral"
      variant="soft"
      size="sm"
      :icon="current.icon"
      :label="current.framework ?? 'Frameworks'"
      trailing-icon="i-lucide-chevron-down"
    />
  </UDropdownMenu>
</template>
