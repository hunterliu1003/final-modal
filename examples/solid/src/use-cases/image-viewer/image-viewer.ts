import { onDrag } from '../../lib/drag'
import { EASE, reducedMotion } from '../../lib/motion'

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
    { duration: 350, easing: EASE, fill: direction === 'out' ? 'forwards' : 'none' },
  )
  /** Rejected when another flight takes over. */
  await flight.finished.catch(() => {})
}

/** Scrolls the page to a thumbnail and its `scroll-margin`. `scrollIntoView` would scroll the page around a frame as well. */
export function reveal(thumbnail: HTMLElement) {
  const { top, bottom } = thumbnail.getBoundingClientRect()
  const margin = Number.parseFloat(getComputedStyle(thumbnail).scrollMarginTop)
  window.scrollBy({ top: Math.min(top - margin, 0) || Math.max(bottom + margin - innerHeight, 0), behavior: 'instant' })
}

/** In pixels per millisecond: faster than this, a short swipe is enough. */
const FLICK = 0.3

interface SlideOptions {
  index: () => number
  count: () => number
  end: (index: number) => void
}

/** Lets a finger or the mouse move a strip of slides sideways, also while it is still on its way. */
export function onSlide(strip: HTMLElement, { index, count, end }: SlideOptions) {
  const content = strip.parentElement!
  const width = () => content.offsetWidth
  let caught = 0

  /** Zoomed in by two fingers, one looks around. The modal does not swipe then either. */
  function onZoom() {
    content.toggleAttribute('data-zoomed', visualViewport!.scale > 1.01)
  }
  visualViewport!.addEventListener('resize', onZoom)
  onZoom()

  function letGo() {
    strip.style.transition = ''
    strip.style.removeProperty('--drag')
  }

  const stop = onDrag(strip, {
    /** Where the modal decides which way a swipe goes, or a drag could be both. */
    slop: 9,
    start({ x, y, event }): boolean | void {
      /** The mouse selects text in a caption. */
      const selecting = event.pointerType === 'mouse' && (event.target as Element).closest('figcaption')
      if (selecting || content.hasAttribute('data-zoomed') || Math.abs(x) <= Math.abs(y))
        return false
      const { left } = strip.getBoundingClientRect()
      strip.style.transition = 'none'
      caught = left - strip.getBoundingClientRect().left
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
    visualViewport!.removeEventListener('resize', onZoom)
    stop()
    letGo()
  }
}

/** A picture shrinks around the finger that pulls it down. Caught on its way back, it keeps the point from before, or it would jump. */
export function setGrip({ currentTarget, clientX, clientY }: Pick<PointerEvent, 'currentTarget' | 'clientX' | 'clientY'>) {
  const strip = currentTarget as HTMLElement
  if (!getComputedStyle(strip).getPropertyValue('--vfm-swipe-progress'))
    strip.style.setProperty('--grip', `${clientX}px ${clientY}px`)
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}
