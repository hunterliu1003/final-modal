import { arrowStep } from '../../lib/arrow-step'
import { onDrag } from '../../lib/drag'

interface Place {
  x: number
  y: number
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
    const step = arrowStep(event, 16)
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
