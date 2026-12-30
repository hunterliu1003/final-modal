<!--
@component
Renders the modals that `useModal()` opens: put one at the root of the app. Of several, the first one does.
-->
<script lang="ts">
  import type { AppModalEntry } from './modals.js'
  import { BROWSER } from 'esm-env'
  import EntryBoundary from './EntryBoundary.svelte'
  import { report } from './lifecycle.svelte.js'
  import { getModals, onceMounted, readable } from './modals.js'
  import ModalsEntry from './ModalsEntry.svelte'
  import ServerEntryBoundary from './ServerEntryBoundary.svelte'

  const Boundary = BROWSER ? EntryBoundary : ServerEntryBoundary
  const modals = getModals()
  const container = readable(modals, state => state.container)
  const entries = readable(modals, state => state.entries)
  const self = {}
  onceMounted(() => modals.addContainer(self))

  /** In a microtask, because before Svelte 5.48.5 the block that threw still runs, and nothing can change in there. */
  function fail(entry: AppModalEntry, error: unknown) {
    queueMicrotask(() => {
      entry.handle.destroy()
      /** SvelteKit 3 gives what its `handleError()` has made of an error that it has reported: as an uncaught one, that would be a second report without a message. */
      if (error instanceof Error)
        report(error)
      else
        console.error(error)
    })
  }
</script>

{#if container() === self}
  {#each entries() as entry (entry.key)}
    <!-- Without it, a modal whose content throws would take the whole page along. -->
    <Boundary onerror={error => fail(entry, error)}>
      <ModalsEntry {entry} />
    </Boundary>
  {/each}
{/if}
