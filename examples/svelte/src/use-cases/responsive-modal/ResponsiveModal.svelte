<script lang="ts">
  import type { FinalModalProps } from '@final-modal/svelte'
  import type { Snippet } from 'svelte'
  import { FinalModal } from '@final-modal/svelte'
  import { MediaQuery } from 'svelte/reactivity'
  import './responsive-modal.css'

  let { open = $bindable(), title, description, children: content, footer, ...props }: FinalModalProps & {
    title: string
    description?: string
    children: Snippet
    footer?: Snippet
  } = $props()

  const id = $props.id()
  let body: HTMLElement

  /** Whether it is a dialog, for what CSS cannot decide. */
  const wide = new MediaQuery('width >= 40rem')
</script>

<FinalModal
  {...props}
  bind:open
  class="responsive-modal"
  overlayClass="responsive-modal__overlay"
  contentClass="responsive-modal__content"
  overlayTransition="responsive-modal-overlay"
  contentTransition={wide.current ? 'responsive-modal-dialog' : 'responsive-modal-sheet'}
  swipeToClose={wide.current ? 'none' : 'down'}
  focusTrap={{ initialFocus: () => body.focus({ preventScroll: true }) }}
  aria-labelledby={id}
  aria-describedby={description && `${id}-description`}
>
  {#snippet children({ close })}
    <div class="responsive-modal__header">
      <h2 {id}>{title}</h2>
      {#if description}
        <p id="{id}-description">{description}</p>
      {/if}
      <button type="button" class="icon-button" aria-label="Close" onclick={close}>
        <i class="icon icon--x"></i>
      </button>
    </div>
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (it has the focus first, so that the arrow keys scroll it) -->
    <div bind:this={body} class="responsive-modal__body" tabindex="0">
      {@render content()}
    </div>
    {#if footer}
      <div class="responsive-modal__footer">
        {@render footer()}
      </div>
    {/if}
  {/snippet}
</FinalModal>
