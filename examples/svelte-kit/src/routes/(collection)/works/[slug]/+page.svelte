<script lang="ts">
  import type { PageProps } from './$types'
  import { pictureUrl, siteUrl } from '#lib/urls.ts'

  const { data }: PageProps = $props()
  const { work } = $derived(data)
</script>

<!-- The work itself is in the modal of the layout, which still has to leave when this page is gone. -->
<svelte:head>
  <title>{work.title}, {work.artist} · Atrium</title>
  <meta name="description" content={work.note}>
  <meta property="og:title" content={work.title}>
  <meta property="og:image" content={siteUrl + pictureUrl(work.slug, 1400)}>
  <meta property="og:image:width" content={String(work.width)}>
  <meta property="og:image:height" content={String(work.height)}>
  <meta property="og:image:alt" content={work.title}>
</svelte:head>
