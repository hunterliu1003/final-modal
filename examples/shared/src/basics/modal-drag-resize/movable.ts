import { onDrag } from '../../lib/drag'

interface Place {
  x: number
  y: number
}

const steps: Record<string, Place> = {
  ArrowLeft: { x: -16, y: 0 },
  ArrowRight: { x: 16, y: 0 },
  ArrowUp: { x: 0, y: -16 },
  ArrowDown: { x: 0, y: 16 },
}

/** Moves the window around a title bar, with a pointer or the arrow keys. Returns a function that stops that. */
export function makeMovable(bar: HTMLElement, moveTo: (place: Place) => void) {
  let from: Place

  function start() {
    from = bar.parentElement!.getBoundingClientRect()
  }

  function move({ x, y }: Place) {
    moveTo({ x: from.x + x, y: from.y + y })
  }

  function onKeydown(event: KeyboardEvent) {
    const step = steps[event.key]
    if (!step)
      return
    event.preventDefault()
    start()
    move(step)
  }

  bar.addEventListener('keydown', onKeydown)
  const stop = onDrag(bar, { start, move, end: move })

  return () => {
    bar.removeEventListener('keydown', onKeydown)
    stop()
  }
}
