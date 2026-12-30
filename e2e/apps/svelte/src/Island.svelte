<script lang="ts">
  import { FinalDialog, FinalModal, useModals } from '@final-modal/svelte'
  import { answer, ask, NAMES } from '../../../mixed/island'

  const modals = useModals()
  let modal = $state(false)
  let dialog = $state(false)
  answer({
    'svelte': () => modal = true,
    'svelte-dialog': () => dialog = true,
    'close all of svelte': () => modals.closeAll(),
  })
</script>

{#snippet buttons()}
  {#each NAMES as name (name)}
    <button onclick={() => ask(name)}>{name}</button>
  {/each}
{/snippet}

<FinalModal bind:open={modal} class="center" contentClass="box" aria-label="svelte">{@render buttons()}</FinalModal>
<FinalDialog bind:open={dialog} aria-label="svelte-dialog">{@render buttons()}</FinalDialog>
