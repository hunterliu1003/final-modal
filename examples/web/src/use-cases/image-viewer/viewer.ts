import type { FinalModalElement } from '@final-modal/web'
import { fly, onSlide, reveal, setGrip } from './image-viewer'
import './image-viewer.css'

/**
 * Opens the slide of the thumbnail that is pressed: there is one for each slide, in the same order. Its picture grows out of
 * the thumbnail and shrinks back into it, so that has to show the whole image.
 */
export function makeViewer(viewer: FinalModalElement, thumbnails: NodeListOf<HTMLElement>) {
  const strip = viewer.querySelector<HTMLElement>('.viewer__strip')!
  const slides = viewer.querySelectorAll<HTMLElement>('.viewer__slide')
  const [previous, next] = viewer.querySelectorAll('button')
  const title = viewer.querySelector('#viewer-title')!
  const position = viewer.querySelector('#viewer-position')!

  let index = -1
  /** The thumbnail whose picture is in the viewer. It is an empty place on the page then, and in sight. */
  let place: HTMLElement | undefined
  let stopSliding = () => {}

  strip.style.setProperty('--count', `${slides.length}`)

  function goTo(target: number) {
    const slide = slides[target]
    if (!slide || target === index)
      return
    index = target
    /** A caption that has the focus gets inert, and keys would go nowhere. */
    if (strip.contains(document.activeElement))
      strip.parentElement!.focus()
    slides.forEach(other => other.inert = other !== slide)
    strip.style.setProperty('--index', `${index}`)
    viewer.style.setProperty('--color', slide.style.getPropertyValue('--color'))
    title.textContent = slide.querySelector('h2')!.textContent
    position.textContent = `${index + 1} of ${slides.length}`
    previous.ariaDisabled = `${index === 0}`
    next.ariaDisabled = `${index === slides.length - 1}`
    for (const near of [index - 1, index, index + 1])
      addLarge(slides[near])
    if (place) {
      setPlace(thumbnails[index])
      reveal(thumbnails[index])
    }
  }

  function setPlace(thumbnail?: HTMLElement) {
    if (place)
      place.style.opacity = ''
    place = thumbnail
    if (place)
      place.style.opacity = '0'
  }

  function flyTo(direction: 'in' | 'out') {
    return fly(slides[index].querySelector('.viewer__picture')!, thumbnails[index], direction)
  }

  viewer.focusTrap = { preventScroll: true, setReturnFocus: () => thumbnails[index] }
  viewer.contentTransition = {
    name: 'viewer',
    onEnter() {
      setPlace(thumbnails[index])
      stopSliding = onSlide(strip, { index: () => index, count: () => slides.length, end: goTo })
      return flyTo('in')
    },
    onLeave() {
      stopSliding()
      /** It can be out of sight again: turning a phone moves everything. */
      reveal(thumbnails[index])
      return flyTo('out')
    },
    onAfterLeave: () => setPlace(),
  }

  viewer.addEventListener('beforeopen', () => {
    /** The captions stay in the page, and would be where somebody has scrolled them the last time. */
    if (viewer.status === 'closed')
      requestAnimationFrame(() => viewer.querySelectorAll('figcaption').forEach(caption => caption.scrollTop = 0))
  })

  thumbnails.forEach((thumbnail, i) => thumbnail.addEventListener('click', () => {
    goTo(i)
    viewer.show()
  }))
  previous.addEventListener('click', () => goTo(index - 1))
  next.addEventListener('click', () => goTo(index + 1))
  strip.addEventListener('pointerdown', setGrip)
  strip.addEventListener('click', ({ target }) => {
    if (target === slides[index])
      viewer.close()
  })
  /** Or the mouse drags the image away. */
  viewer.addEventListener('dragstart', event => event.preventDefault())
  viewer.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return
    if (event.key === 'ArrowLeft')
      goTo(index - 1)
    else if (event.key === 'ArrowRight')
      goTo(index + 1)
  })
}

/** Puts the large picture of a slide over the small one, once it is decoded. */
function addLarge(slide: HTMLElement | undefined) {
  const picture = slide?.querySelector('.viewer__picture')
  if (!picture || picture.children.length > 1)
    return
  const large = new Image()
  large.src = slide!.dataset.large!
  large.alt = ''
  picture.append(large)
  large.decode().then(() => large.style.opacity = '1', () => {})
}
