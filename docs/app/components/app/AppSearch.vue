<script setup lang="ts">
/** The one of Docus finds words in the code before those of the text, and in the CSS of its highlighter. */
import type { ContentNavigationItem } from '@nuxt/content'

defineProps<{ navigation?: ContentNavigationItem[] }>()

const { data: files } = useLazyAsyncData('search', () => queryCollectionSearchSections('docs', { ignoredTags: ['style', 'pre'] }), { server: false })
</script>

<template>
  <LazyUContentSearch :files="files" :navigation="navigation" />
</template>
