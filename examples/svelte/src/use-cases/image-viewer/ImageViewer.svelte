<script lang="ts" generics="Image extends ViewerImage">
  import type { TransitionOptions } from '@final-modal/svelte'
  import type { Snippet } from 'svelte'
  import type { ViewerImage } from './image-viewer'
  import { FinalModal } from '@final-modal/svelte'
  import { fly, onSlide, reveal, setGrip } from './image-viewer'
  import './image-viewer.css'

  let { open = $bindable(), index = $bindable(), images, thumbnail, caption }: {
    open: boolean
    index: number
    images: Image[]
    /** What an image grows out of and shrinks back into: an element that shows the whole image, and can have the focus. */
    thumbnail: (index: number) => HTMLElement | null
    caption: Snippet<[Image]>
  } = $props()

  const image = $derived(images[index])
  let strip: HTMLElement

  function show(next: number) {
    if (!images[next])
      return
    index = next
    showPlace()
    /** A caption that had the focus is inert now, and keys would go nowhere. */
    if (strip.contains(document.activeElement))
      strip.parentElement!.focus()
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return
    if (event.key === 'ArrowLeft')
      show(index - 1)
    else if (event.key === 'ArrowRight')
      show(index + 1)
  }

  const followFinger = (strip: HTMLElement) => onSlide(strip, {
    index: () => index,
    count: () => images.length,
    end: show,
  })

  /** While a picture is away from it, its place on the page is empty, and in sight. */
  let away = $state(false)
  $effect(() => {
    const place = away && thumbnail(index)
    if (!place)
      return
    place.style.opacity = '0'
    return () => place.style.opacity = ''
  })
  function showPlace() {
    const place = thumbnail(index)
    if (place)
      reveal(place)
  }

  async function flyTo(direction: 'in' | 'out') {
    const picture = strip.children[index]?.firstElementChild
    const place = thumbnail(index)
    if (picture && place)
      await fly(picture as HTMLElement, place, direction)
  }

  const transition: TransitionOptions = {
    name: 'viewer',
    onEnter() {
      away = true
      return flyTo('in')
    },
    onLeave() {
      /** It can be out of sight again: turning a phone moves everything. */
      showPlace()
      return flyTo('out')
    },
    onAfterLeave() {
      away = false
    },
  }

  function showOnceDecoded(large: HTMLImageElement) {
    large.decode().then(() => large.style.opacity = '1', () => {})
  }
</script>

<FinalModal
  bind:open
  class="viewer"
  contentClass="viewer__content"
  overlayClass="viewer__backdrop"
  overlayTransition="viewer-backdrop"
  contentTransition={transition}
  swipeToClose="down"
  focusTrap={{ preventScroll: true, setReturnFocus: previous => thumbnail(index) ?? previous }}
  aria-label={image?.title}
  style={image && `--color: ${image.color}`}
  {onkeydown}
  ondragstart={event => event.preventDefault()}
>
  {#snippet children({ close, status })}
    <div class="viewer__bar">
      <button type="button" class="icon-button" aria-label="Previous" aria-disabled={index === 0} onclick={() => show(index - 1)}>
        <i class="icon icon--chevron-left"></i>
      </button>
      <p role="status">
        <span class="visually-hidden">{image?.title},</span> {index + 1} of {images.length}
      </p>
      <button type="button" class="icon-button" aria-label="Next" aria-disabled={index === images.length - 1} onclick={() => show(index + 1)}>
        <i class="icon icon--chevron-right"></i>
      </button>
      <button type="button" class="icon-button" aria-label="Close" onclick={close}>
        <i class="icon icon--x"></i>
      </button>
    </div>

    <!-- svelte-ignore a11y_no_static_element_interactions (the buttons and the arrow keys do the same) -->
    <div
      bind:this={strip}
      class="viewer__strip"
      style:--index={index}
      style:--count={images.length}
      onpointerdown={setGrip}
      {@attach status !== 'closing' && followFinger}
    >
      {#each images as slide, i (slide.large)}
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions (Esc closes it as well) -->
        <figure
          class="viewer__slide"
          style:--width={slide.width}
          style:--height={slide.height}
          inert={i !== index}
          onclick={event => event.target === event.currentTarget && close()}
        >
          <div class="viewer__picture" style:background={slide.color}>
            <img src={slide.small} alt={slide.alt} decoding="sync">
            {#if Math.abs(i - index) <= 1}
              <img src={slide.large} alt="" {@attach showOnceDecoded}>
            {/if}
          </div>
          <!-- svelte-ignore a11y_no_noninteractive_tabindex (with the focus, the arrow keys scroll it) -->
          <figcaption class="viewer__caption" tabindex="0">
            {@render caption(slide)}
          </figcaption>
        </figure>
      {/each}
    </div>
  {/snippet}
</FinalModal>
