<script lang="ts">
  import type { FinalDialogProps } from '@final-modal/svelte'
  import { FinalDialog } from '@final-modal/svelte'
  import { texts } from '../../shared/texts'
  import AnotherModal from './AnotherModal.svelte'
  import PageBehind from './PageBehind.svelte'

  const { name, withModal, ...props }: FinalDialogProps & { name: string, withModal?: boolean } = $props()

  let open = $state(true)
</script>

<PageBehind onOpen={() => open = true} />

<FinalDialog {...props} bind:open class="card" aria-labelledby="dialog-title">
  {#snippet children({ close })}
    <h2 id="dialog-title" class="modal__title">{name}</h2>
    <p class="modal__text">{texts[name]}</p>
    <div class="modal__buttons">
      {#if withModal}<AnotherModal contentClass="card" contentTransition="vfm-fade" overlayTransition="vfm-fade" />{/if}
      <button type="button" class="button" onclick={close}>Close</button>
    </div>
  {/snippet}
</FinalDialog>
