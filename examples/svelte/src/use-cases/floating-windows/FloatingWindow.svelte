<script lang="ts">
  import type { Snippet } from 'svelte'
  import type { Place } from './floating-window'
  import { FinalModal } from '@final-modal/svelte'
  import { untrack } from 'svelte'
  import { makeFloating } from './floating-window'
  import './floating-window.css'

  let { open = $bindable(), title, start, min, children: content }: {
    open: boolean
    title: string
    /** Where it opens first: `100cqw` and `100cqh` are the right and the bottom of the screen. */
    start: Place
    min: { width: string, height: string }
    children: Snippet
  } = $props()

  const hint = $props.id()
  let bar: HTMLElement
  let place = $state.raw(untrack(() => start))
  let level = $state(0)

  /** Without a focus trap, the modal leaves the focus alone. */
  function takeFocus(bar: HTMLElement) {
    const opener = document.activeElement
    bar.focus()
    return () => {
      if (opener instanceof HTMLElement && bar.closest('.window')!.contains(document.activeElement))
        opener.focus()
    }
  }
</script>

<FinalModal
  bind:open
  class="window"
  contentClass="window__content"
  contentStyle="--left: {place.left}; --top: {place.top}; --width: {place.width}; --height: {place.height ?? 'auto'};
    --min-width: {min.width}; --min-height: {min.height}"
  contentTransition="window"
  zIndexFn={() => 100 + level}
  background="interactive"
  focusTrap={false}
  lockScroll={false}
  hideOverlay
  aria-label={title}
>
  {#snippet children({ close, status })}
    <!-- Without a tabindex, Safari gives a button that is pressed no focus. The arrow keys need it. -->
    <button
      bind:this={bar}
      type="button"
      tabindex="0"
      class="window__bar"
      aria-label="Move {title}"
      aria-describedby={hint}
      {@attach status !== 'closing' && takeFocus}
    >
      {title}
    </button>
    <button type="button" class="icon-button window__close" aria-label="Close {title}" onclick={close}>
      <i class="icon icon--x"></i>
    </button>
    <div class="window__body">
      {@render content()}
    </div>
    <button
      type="button"
      tabindex="0"
      class="window__corner"
      aria-label="Resize {title}"
      aria-describedby={hint}
      {@attach corner => makeFloating(bar, corner, {
        change: next => place = { ...place, ...next },
        level: next => level = next,
      })}
    ></button>
    <span id={hint} hidden>With the arrow keys, further with Shift</span>
  {/snippet}
</FinalModal>
