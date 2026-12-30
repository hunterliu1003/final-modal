<!--
@component
Renders the modals that `useModal()` opens: put one at the root of the app. Of several, the first one does.
-->
<script lang="ts">
  import type { AppModalEntry } from './modals.js'
  import { report } from './lifecycle.svelte.js'
  import { getModals, onceMounted, readable } from './modals.js'
  import ModalsEntry from './ModalsEntry.svelte'

  const modals = getModals()
  const read = readable(modals)
  const self = {}
  onceMounted(() => modals.addContainer(self))
  /** Only after that: before Svelte 5.52, a server computes it at once. */
  const { container, entries } = $derived(read())

  /** In a microtask, because before Svelte 5.48.5 the block that threw still runs, and nothing can change in there. */
  function fail(entry: AppModalEntry, error: unknown) {
    queueMicrotask(() => {
      entry.handle.destroy()
      report(error)
    })
  }
</script>

{#if container === self}
  {#each entries as entry (entry.key)}
    <!-- Without it, a modal whose content throws would take the whole page along. -->
    <svelte:boundary onerror={error => fail(entry, error)}>
      <ModalsEntry {entry} />
    </svelte:boundary>
  {/each}
{/if}
