<script lang="ts">
  import { FinalModal } from '@final-modal/svelte'

  let { open = $bindable(), onKeep, onDiscard }: { open: boolean, onKeep: () => void, onDiscard: () => void } = $props()

  const id = $props.id()
</script>

<FinalModal
  bind:open
  class="keep"
  overlayClass="keep__overlay"
  contentClass="keep__content"
  overlayTransition="steps-overlay"
  contentTransition="keep"
  focusTrap={{ initialFocus: '.button' }}
  aria-labelledby="{id}-title"
  aria-describedby="{id}-text"
>
  {#snippet children({ close })}
    <h2 id="{id}-title">Keep this booking for later?</h2>
    <p id="{id}-text" class="muted">Nothing is booked yet. What you entered stays while this page is open.</p>
    <button type="button" class="button button--primary" onclick={onKeep}>Keep for later</button>
    <button type="button" class="button" onclick={close}>Go on booking</button>
    <button type="button" class="button keep__discard" onclick={onDiscard}>Discard</button>
  {/snippet}
</FinalModal>
