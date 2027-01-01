<script setup lang="ts">
import type { ContentNavigationItem } from '@nuxt/content'

const navigation = inject<Ref<ContentNavigationItem[]>>('navigation')!

/** The basic examples keep the paths they always had, next to those of the use cases, under a heading of their own. */
const sections = computed(() => navigation.value.flatMap((section) => {
  const basics = section.children?.filter(page => page.basic) ?? []
  if (!basics.length)
    return section
  return [
    { ...section, children: section.children!.filter(page => !page.basic).map(page => ({ ...page, exact: true })) },
    { title: 'Basics', path: `${section.path}#basics`, icon: 'i-lucide-shapes', page: false, children: basics },
  ]
}))
</script>

<template>
  <UContentNavigation :collapsible="false" highlight :navigation="sections" aria-label="Pages" />
</template>
