<script lang="ts">
  import type { LayoutProps } from './$types'
  import { page } from '$app/state'
  import { siteUrl } from '#lib/urls.ts'
  import '@final-modal/svelte/style.css'
  import '@fontsource-variable/newsreader/standard.css'
  import '#lib/fonts.css'
  import '#lib/theme.css'
  import '#lib/icons.css'

  const { children }: LayoutProps = $props()

  /** Without the query, which campaigns add, and without the slash at the end, which some hosts add. */
  const canonical = $derived(siteUrl + page.url.pathname.replace(/\/$/, ''))
</script>

<svelte:head>
  <link rel="canonical" href={canonical}>
  <meta property="og:url" content={canonical}>
  <meta property="og:site_name" content="Atrium">
  <meta name="twitter:card" content="summary_large_image">
</svelte:head>

{@render children()}
