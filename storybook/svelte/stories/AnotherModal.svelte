<script lang="ts">
  import type { FinalModalProps } from '@final-modal/svelte'
  import { FinalModal, useModals } from '@final-modal/svelte'
  import { overlays } from '../../shared/texts'
  import AnotherModal from './AnotherModal.svelte'

  /** Each one opens the next, up to the `last`. */
  const { level = 2, last = 2, ...props }: FinalModalProps & { level?: number, last?: number } = $props()

  const { closeAll } = useModals()
  let open = $state(false)
  const overlayBehavior = $derived(level < last ? 'persist' : 'auto')
</script>

<button type="button" class="button button--primary" onclick={() => open = true}>Open another</button>

<FinalModal
  {...props}
  bind:open
  {overlayBehavior}
  contentStyle="--level: {level}"
  class="modal"
  aria-labelledby="modal-title-{level}"
>
  {#snippet children({ close })}
    <h2 id="modal-title-{level}" class="modal__title">Modal {level}</h2>
    <p class="modal__text">{overlays[overlayBehavior]}</p>
    <div class="modal__buttons">
      {#if level < last}<AnotherModal {...props} level={level + 1} {last} />{/if}
      {#if level > 2 && level === last}<button type="button" class="button button--primary" onclick={closeAll}>Close all</button>{/if}
      <button type="button" class="button" onclick={close}>Close</button>
    </div>
  {/snippet}
</FinalModal>
