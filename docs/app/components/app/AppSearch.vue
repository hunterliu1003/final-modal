<script setup lang="ts">
/** The one of Docus also finds the CSS of the code blocks. */
import type { ContentNavigationItem } from '@nuxt/content'

defineProps<{ navigation?: ContentNavigationItem[] }>()

const { data: files } = useLazyAsyncData('search', () => queryCollectionSearchSections('docs', { ignoredTags: ['style'] }), { server: false })
</script>

<template>
  <LazyUContentSearch :files="files" :navigation="navigation" />
</template>
