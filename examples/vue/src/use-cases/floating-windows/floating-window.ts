import { arrowStep } from '../../lib/arrow-step'
import { onDrag } from '../../lib/drag'
import { EASE, reducedMotion } from '../../lib/motion'

/** Where a window is and how big, as CSS lengths. The style sheet has the last word: it keeps the window on the screen. */
export interface Place {
  left: string
  top: string
  width: string
  /** As high as its content without one. */
  height?: string
}

export interface FloatingOptions {
  /** It was moved or resized. */
  change: (place: Partial<Place>) => void
  /** How many windows are behind it now. */
  level: (level: number) => void
}

/** A window that is thrown glides on. The easing starts at 4.5 times its average speed, and that has to be the speed of the pointer. */
const GLIDE = { duration: 350, easing: EASE }
const GLIDE_TIME = GLIDE.duration / 4.5

/** The windows on the page, from the back to the front. */
let order: FloatingOptions['level'][] = []

/** Moves a window by its title bar, resizes it by its corner, and brings it to the front. Returns a function that stops that. */
export function makeFloating(bar: HTMLElement, corner: HTMLElement, { change, level }: FloatingOptions) {
  const content = bar.closest<HTMLElement>('.window__content')!
  const controller = new AbortController()
  const { signal } = controller
  /** Where the drag began. */
  let from = measure()
  let glide: Animation | undefined

  /** By its middle, which stays where it is while the window grows in. */
  function measure() {
    const screen = content.parentElement!.getBoundingClientRect()
    const box = content.getBoundingClientRect()
    const style = getComputedStyle(content)
    const width = Number.parseFloat(style.width)
    const height = Number.parseFloat(style.height)
    const left = box.left + (box.width - width) / 2 - screen.left
    const top = box.top + (box.height - height) / 2 - screen.top
    return { left, top, width, height, widest: screen.width - left, highest: screen.height - top }
  }

  /** Takes hold of the window, also when it still glides, and tells where it is. */
  function hold() {
    const here = measure()
    if (glide?.playState === 'running') {
      glide.cancel()
      move(here, 0, 0)
    }
    return here
  }

  function move({ left, top }: typeof from, x: number, y: number) {
    change({ left: `${left + x}px`, top: `${top + y}px` })
  }

  function resize({ left, top, width, height, widest, highest }: typeof from, x: number, y: number) {
    change({
      left: `${left}px`,
      top: `${top}px`,
      width: `${Math.max(0, Math.min(width + x, widest))}px`,
      height: `${Math.max(0, Math.min(height + y, highest))}px`,
    })
  }

  function raise() {
    if (order.at(-1) === level)
      return
    order = [...order.filter(other => other !== level), level]
    order.forEach((tell, index) => tell(index))
  }

  function control(element: HTMLElement, act: typeof move) {
    element.addEventListener('pointerdown', ({ isPrimary }) => {
      if (isPrimary)
        from = hold()
    }, { signal })
    element.addEventListener('keydown', (event) => {
      const step = arrowStep(event, 10)
      if (!step)
        return
      event.preventDefault()
      act(hold(), step.x, step.y)
    }, { signal })
  }

  control(bar, move)
  control(corner, resize)
  content.addEventListener('pointerdown', raise, { signal })
  content.addEventListener('focusin', raise, { signal })
  raise()

  const stops = [
    onDrag(bar, {
      move: ({ x, y }) => move(from, x, y),
      end({ x, y, velocityX, velocityY }, cancelled) {
        if (cancelled)
          return
        if (reducedMotion())
          return move(from, x, y)
        const { left, top } = measure()
        move(from, x + velocityX * GLIDE_TIME, y + velocityY * GLIDE_TIME)
        glide = content.animate([{ translate: `${left}px ${top}px`, offset: 0 }], GLIDE)
      },
    }),
    onDrag(corner, {
      move: ({ x, y }) => resize(from, x, y),
      end: ({ x, y }, cancelled) => cancelled || resize(from, x, y),
    }),
  ]

  return () => {
    controller.abort()
    stops.forEach(stop => stop())
    order = order.filter(other => other !== level)
  }
}
