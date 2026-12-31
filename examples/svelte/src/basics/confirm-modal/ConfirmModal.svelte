<script module lang="ts">
  export interface Question {
    title: string
    text: string
    /** What the two buttons do, in a word or two. */
    yes: string
    no: string
    danger?: boolean
  }
</script>

<script lang="ts">
  import type { FinalModalProps } from '@final-modal/svelte'
  import { FinalModal } from '@final-modal/svelte'
  import './confirm-modal.css'

  let { open = $bindable(), title, text, yes, no, danger, onConfirm, ...props }: FinalModalProps & Question & { onConfirm: () => void } = $props()

  const id = $props.id()
  let harmless: HTMLButtonElement
</script>

<FinalModal
  {...props}
  bind:open
  class="confirm"
  overlayClass="confirm__overlay"
  contentClass="confirm__content"
  overlayTransition="confirm"
  contentTransition="confirm"
  focusTrap={{ initialFocus: () => harmless.focus({ preventScroll: true }) }}
  aria-labelledby="{id}-title"
  aria-describedby="{id}-text"
>
  {#snippet children({ close })}
    <h2 id="{id}-title">{title}</h2>
    <p id="{id}-text">{text}</p>
    <div class="confirm__buttons">
      <button bind:this={harmless} type="button" class="button" onclick={close}>{no}</button>
      <button type="button" class={['button', danger ? 'confirm__danger' : 'button--primary']} onclick={onConfirm}>{yes}</button>
    </div>
  {/snippet}
</FinalModal>
