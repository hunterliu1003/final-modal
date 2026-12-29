import { onDrag } from '../../lib/drag'
import { reducedMotion } from '../../lib/motion'

export interface ViewerImage {
  /** The source of its thumbnail, so that it is there at once. */
  small: string
  large: string
  /** The size of the large one, which is never shown larger than that. */
  width: number
  height: number
  alt: string
  title: string
  /** Its average color, which tints the background. */
  color: string
}

/** Moves a picture between its thumbnail on the page and its place in the viewer. Called again meanwhile, it goes on from where the picture is. */
export async function fly(picture: HTMLElement, thumbnail: HTMLElement, direction: 'in' | 'out') {
  if (reducedMotion())
    return
  const flying = picture.getAnimations().length > 0
  const now = picture.getBoundingClientRect()
  /** Puts every picture into its slide, and the slides into their place: the flight is measured against that. */
  for (const animation of document.getAnimations()) {
    const { target } = animation.effect as KeyframeEffect
    if (target?.contains(picture) || target?.matches('.viewer__picture'))
      animation.cancel()
  }
  const place = picture.getBoundingClientRect()
  const there = thumbnail.getBoundingClientRect()
  /** A swipe has scaled the boxes around it. */
  const zoom = place.width / picture.offsetWidth

  const path = direction === 'in' ? [flying ? now : there, place] : [now, there]
  const flight = picture.animate(
    path.map(box => ({
      translate: `${(box.x - place.x) / zoom}px ${(box.y - place.y) / zoom}px`,
      scale: box.width / place.width,
    })),
    { duration: 350, easing: getComputedStyle(picture).getPropertyValue('--ease'), fill: direction === 'out' ? 'forwards' : 'none' },
  )
  /** Rejected when another flight takes over. */
  await flight.finished.catch(() => {})
}

/** In pixels per millisecond: faster than this, a short swipe is enough. */
const FLICK = 0.3

interface SlideOptions {
  index: () => number
  count: () => number
  start: () => void
  end: (index: number) => void
}

/** Lets a finger or the mouse move a strip of slides sideways, also while it is still on its way. */
export function onSlide(strip: HTMLElement, { index, count, start, end }: SlideOptions) {
  const width = () => strip.parentElement!.offsetWidth
  let caught = 0

  function letGo() {
    strip.style.transition = ''
    strip.style.removeProperty('--drag')
  }

  const stop = onDrag(strip, {
    start({ x, y, event }) {
      /** The mouse selects text in a caption. */
      const selecting = event.pointerType === 'mouse' && (event.target as Element).closest('figcaption')
      if (selecting || Math.abs(x) <= Math.abs(y))
        return false
      const { left } = strip.getBoundingClientRect()
      strip.style.transition = 'none'
      caught = left - strip.getBoundingClientRect().left
      start()
    },
    move({ x }) {
      const offset = caught + x
      const within = clamp(offset, (index() - count() + 1) * width(), index() * width())
      const over = offset - within
      /** Past the first and the last, it gives way less and less. */
      strip.style.setProperty('--drag', `${within + over * width() / (Math.abs(over) + 2 * width())}px`)
    },
    end({ x, velocityX }, cancelled) {
      const flick = Math.abs(velocityX) > FLICK ? Math.sign(velocityX) / 2 : 0
      const passed = cancelled ? 0 : Math.round((caught + x) / width() + flick)
      letGo()
      end(clamp(index() - passed, 0, count() - 1))
    },
  })

  return () => {
    stop()
    letGo()
  }
}

/** Lets the slides follow a swipe that closes the modal. */
export function onSwipe(content: HTMLElement) {
  const root = content.parentElement!
  const slide = content.querySelector('.viewer__slide')!
  let caught = 0

  function follow(offset: number) {
    root.toggleAttribute('data-swiped', offset !== 0)
    root.style.setProperty('--swiped', `${offset / content.offsetHeight}`)
  }

  /** The modal has no event for a swipe: only the style of its content tells how far it is. */
  const observer = new MutationObserver(() => {
    const offset = new DOMMatrix(content.style.transform).m42
    /** It counts from zero, also when a picture is caught on its way back. */
    if (!root.hasAttribute('data-swiped'))
      caught = new DOMMatrix(getComputedStyle(slide).transform).m42
    follow(offset && caught + offset)
  })

  function onPointerdown({ isPrimary, clientX, clientY }: PointerEvent) {
    if (isPrimary && !slide.getAnimations().length)
      root.style.setProperty('--grip', `${clientX}px ${clientY}px`)
  }

  /** It may be opened again while a swipe still closes it. */
  follow(0)
  observer.observe(content, { attributeFilter: ['style'] })
  content.addEventListener('pointerdown', onPointerdown)
  return () => {
    observer.disconnect()
    content.removeEventListener('pointerdown', onPointerdown)
  }
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}
