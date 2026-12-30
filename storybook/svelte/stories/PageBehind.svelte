<script lang="ts">
  import type { Snippet } from 'svelte'
  import { page } from '../../shared/texts'

  const { onOpen, children }: { onOpen: () => void, children?: Snippet } = $props()
</script>

<main class="page">
  <h1 class="page__title">{page.title}</h1>
  <p class="muted">{page.text}</p>
  <div class="page__bar">
    <button type="button" class="button button--primary" onclick={onOpen}>Open</button>
    <p role="status">{@render children?.()}</p>
  </div>
  {#each page.rows as row (row)}
    <label class="page__row">
      <input type="checkbox">
      {row}
    </label>
  {/each}
</main>
