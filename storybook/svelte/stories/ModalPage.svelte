<script lang="ts">
  import type { FinalModalProps } from '@final-modal/svelte'
  import { FinalModal } from '@final-modal/svelte'
  import { texts } from '../../shared/texts'
  import AnotherModal from './AnotherModal.svelte'
  import PageBehind from './PageBehind.svelte'

  /** With `last`, it opens others, up to that one. */
  const { name, status, last, ...props }: FinalModalProps & { name: string, status?: string, last?: number } = $props()

  let open = $state(true)
</script>

<PageBehind onOpen={() => open = true}>{status}</PageBehind>

<FinalModal {...props} bind:open class="modal" aria-labelledby="modal-title">
  {#snippet children({ close })}
    <h2 id="modal-title" class="modal__title">{name}</h2>
    <p class="modal__text">{status ?? texts[name]}</p>
    <label class="modal__field">
      Note
      <input>
    </label>
    <div class="modal__buttons">
      {#if last}<AnotherModal {...props} {last} />{/if}
      <button type="button" class="button" onclick={close}>Close</button>
    </div>
  {/snippet}
</FinalModal>
