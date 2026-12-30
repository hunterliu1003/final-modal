<script lang="ts">
  import type { FinalModalProps } from '@final-modal/svelte'
  import type { Snippet } from 'svelte'
  import { FinalModal } from '@final-modal/svelte'
  import { onMount, tick } from 'svelte'
  import { on } from 'svelte/events'
  import { MediaQuery } from 'svelte/reactivity'
  import { autoHeight } from '../../lib/auto-height'
  import { showField } from '../../lib/show-field'
  import { followKeyboard } from './keyboard'
  import './steps-dialog.css'

  let { open = $bindable(), step = $bindable(), title, steps, action, summary, onNext, ...props }: FinalModalProps & {
    step: number
    /** Names the dialog. */
    title: string
    /** The last one is the end: it is not counted, and nothing goes back from it. */
    steps: { heading: string, content: Snippet }[]
    /** What the button that goes on says. */
    action: string
    summary: Snippet
    onNext: () => void
  } = $props()

  const count = $derived(steps.length - 1)
  const ended = $derived(step === count)

  const id = $props.id()
  const heading = () => document.getElementById(`${id}-${step}`)
  let movedAt = 0
  $effect(() => {
    heading()?.focus()
    movedAt = performance.now()
  })

  /** The second press of a double one was meant for the step before, not for what lies under the finger now. A key has no `detail`. */
  function dropSecondPress(event: MouseEvent) {
    if (event.detail && performance.now() - movedAt < 300) {
      event.preventDefault()
      event.stopPropagation()
    }
  }

  /** Goes on, or to the first field in which the step found something wrong. */
  async function goOn(form: HTMLFormElement) {
    const from = step
    onNext()
    await tick()
    if (step === from)
      form.querySelector<HTMLElement>('[data-place="here"] :is(input[aria-invalid="true"], [aria-invalid="true"] input:enabled)')?.focus()
  }

  /** Where it is a sheet, it can be swiped away. The styles change at the same width. */
  const phone = new MediaQuery('max-width: 40rem')

  onMount(() => {
    const mounted = new AbortController()
    followKeyboard(mounted.signal)
    return () => mounted.abort()
  })
</script>

<FinalModal
  bind:open
  class="steps"
  overlayClass="steps__overlay"
  contentClass="steps__content"
  overlayTransition="steps-overlay"
  contentTransition="steps"
  overlayBehavior="persist"
  swipeToClose={phone.current ? 'down' : 'none'}
  focusTrap={{ initialFocus: () => heading()! }}
  aria-label={title}
  {...props}
>
  {#snippet children({ close })}
    <form
      novalidate
      {@attach form => on(form, 'click', dropSecondPress, { capture: true })}
      onsubmit={(event) => {
        event.preventDefault()
        ended ? close() : goOn(event.currentTarget)
      }}
      onfocusin={showField}
    >
      <div class="steps__bar">
        {#if step && !ended}
          <button type="button" class="icon-button steps__back" aria-label="Back" onclick={() => step--}>
            <i class="icon icon--chevron-left"></i>
          </button>
        {/if}
        {#if !ended}
          <span id="{id}-count" class="steps__count" style:--progress={(step + 1) / count}>Step {step + 1} of {count}</span>
        {/if}
        <button type="button" class="icon-button steps__close" aria-label="Close" onclick={close}>
          <i class="icon icon--x"></i>
        </button>
      </div>

      <div class="steps__box">
        <div class="steps__panels" {@attach panels => autoHeight(panels.parentElement!, panels)}>
          {#each steps as { heading: text, content }, index (index)}
            <div class="steps__panel" data-place={index < step ? 'before' : index > step ? 'after' : 'here'} inert={index !== step}>
              <h2 id="{id}-{index}" tabindex="-1" aria-describedby="{id}-count">{text}</h2>
              {@render content()}
            </div>
          {/each}
        </div>
      </div>

      <div class="steps__foot">
        <output class="steps__summary">{@render summary()}</output>
        <button class="button button--primary">{action}</button>
      </div>
    </form>
  {/snippet}
</FinalModal>
