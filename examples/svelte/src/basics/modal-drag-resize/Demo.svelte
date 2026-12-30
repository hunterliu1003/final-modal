<script lang="ts">
  import { FinalModal } from '@final-modal/svelte'
  import { makeMovable } from './movable'
  import './notes-window.css'

  const works = [
    { title: 'Irises at Yatsuhashi', image: 'art/irises-at-yatsuhashi-1400.webp' },
    { title: 'Wheat Field with Cypresses', image: 'art/wheat-field-with-cypresses-1400.webp' },
    { title: 'The Harvesters', image: 'art/harvesters-1400.webp' },
  ]
  let index = $state(0)
  const work = $derived(works[index % works.length]!)

  let open = $state(false)
  let place = $state.raw({ x: 24, y: 24 })
  let notes = $state('')

  let opener: HTMLButtonElement
  let field: HTMLTextAreaElement
</script>

<main class="stage">
  <img class="work" src={work.image} alt="">
  <h1 class="work-title">{work.title}</h1>
  <div class="work__buttons">
    <button bind:this={opener} type="button" class="button" aria-pressed={open} onclick={() => open = !open}>
      <i class="icon icon--sticky-note"></i>Notes
    </button>
    <button type="button" class="button" onclick={() => index++}>Next work</button>
  </div>
</main>

<!-- Without a focus trap, the focus is yours to move. -->
<FinalModal
  bind:open
  keepMounted
  background="interactive"
  focusTrap={false}
  lockScroll={false}
  hideOverlay
  contentClass="notes__content"
  contentTransition="notes"
  contentStyle="--x: {place.x}px; --y: {place.y}px"
  aria-label="Notes"
  onOpened={() => field.focus()}
  onClosed={() => opener.focus()}
>
  <!-- Without a tabindex, Safari gives a button that is pressed no focus. The arrow keys need it. -->
  <button type="button" tabindex="0" class="notes__bar" aria-label="Notes, move with the arrow keys" {@attach bar => makeMovable(bar, next => place = next)}>
    Notes
  </button>
  <button type="button" class="icon-button" aria-label="Close" onclick={() => open = false}>
    <i class="icon icon--x"></i>
  </button>
  <textarea bind:this={field} bind:value={notes} aria-label="Your notes" placeholder="What do you see?"></textarea>
</FinalModal>
