<script lang="ts">
  import type { FinalModalProps, StoppableEvent } from '@final-modal/svelte'
  import type { Snippet } from 'svelte'
  import { FinalModal, useModals } from '@final-modal/svelte'
  import { nudge } from './motion'
  import './panel.css'

  let { open = $bindable(), title, status, busy, onBeforeClose, children: content, footer, ...props }: FinalModalProps & {
    title: string
    /** What a screen reader says as soon as it changes. */
    status?: string
    /** Meanwhile nothing closes the panel. */
    busy?: boolean
    children: Snippet
    footer?: Snippet
  } = $props()

  const id = $props.id()
  let header: HTMLElement
  const modals = useModals()

  /** How many panels lie on top of this one. One that leaves does not count any more, and keeps its own place in the stack. */
  let last = 0
  const above = $derived.by(() => {
    const staying = modals.opened.filter(({ status }) => status !== 'closing')
    const index = staying.findIndex(({ modalId }) => modalId === id)
    if (index >= 0)
      last = staying.length - 1 - index
    return last
  })

  /** How often somebody tried to close it while it was busy: the status is read again each time. */
  let attempts = $state(0)

  function refuse(event: StoppableEvent) {
    event.stop()
    attempts++
    nudge(header.parentElement!)
  }
</script>

<FinalModal
  bind:open
  modalId={id}
  class="panel"
  overlayClass="panel__overlay"
  contentClass="panel__content"
  contentStyle="--above: {above}"
  overlayTransition="panel-overlay"
  contentTransition="panel"
  overlayBehavior="persist"
  swipeToClose="right"
  aria-labelledby="{id}-title"
  onBeforeClose={busy ? refuse : onBeforeClose}
  {...props}
>
  {#snippet children({ close })}
    <div bind:this={header} class="panel__header">
      <h2 id="{id}-title">{title}</h2>
      <button type="button" class="icon-button" aria-label="Close" onclick={close}>
        <i class="icon icon--x"></i>
      </button>
    </div>
    <div class="panel__body">
      {@render content()}
    </div>
    {#if footer}
      <div class="panel__footer">
        {@render footer()}
      </div>
    {/if}
    <p class="visually-hidden" role="status">
      {#key attempts}
        <span>{status}</span>
      {/key}
    </p>
  {/snippet}
</FinalModal>
