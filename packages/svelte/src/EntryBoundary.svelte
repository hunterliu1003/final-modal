<!-- `pending` lets a modal that awaits something open once it has that, without holding back the rest of the page. -->
<script lang="ts">
  import type { Snippet } from 'svelte'

  const { onerror, children }: { onerror: (error: unknown) => void, children: Snippet } = $props()
</script>

<svelte:boundary {onerror}>
  {@render children()}
  {#snippet pending()}{/snippet}
</svelte:boundary>
