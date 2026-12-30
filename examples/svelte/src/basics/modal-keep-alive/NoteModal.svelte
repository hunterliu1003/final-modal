<script lang="ts">
  import { FinalModal } from '@final-modal/svelte'
  import './note.css'

  const { onSend }: { onSend: (note: string) => void } = $props()

  const id = $props.id()
  let field: HTMLTextAreaElement
  let note = $state('')

  function submit(event: SubmitEvent) {
    event.preventDefault()
    onSend(note)
  }
</script>

<FinalModal
  class="note"
  overlayClass="note__overlay"
  contentClass="note__content"
  overlayTransition="note"
  contentTransition="note"
  focusTrap={{ initialFocus: () => field }}
  aria-labelledby={id}
>
  {#snippet children({ close })}
    <form onsubmit={submit}>
      <h2 {id}>A note to the museum</h2>
      <label class="field">
        <span>What did you like, and what not?</span>
        <textarea bind:this={field} bind:value={note} required></textarea>
      </label>
      <div class="note__buttons">
        <button type="button" class="button" onclick={close}>Later</button>
        <button type="submit" class="button button--primary">Send</button>
      </div>
    </form>
  {/snippet}
</FinalModal>
