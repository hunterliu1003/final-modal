<!-- A server would render nothing but `pending`. -->
<script lang="ts">
  import type { ComponentProps } from 'svelte'
  import type EntryBoundary from './EntryBoundary.svelte'

  const { onerror, children }: ComponentProps<typeof EntryBoundary> = $props()
</script>

<svelte:boundary {onerror}>
  {@render children()}
</svelte:boundary>
