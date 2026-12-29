export interface Drag {
  /** How far the pointer is from where it was pressed. */
  x: number
  y: number
  /** How fast it moves, in pixels per millisecond. */
  velocityX: number
  velocityY: number
  event: PointerEvent
}

export interface DragOptions {
  /** A press that moves no further is a click. By default 4 pixels with the mouse, and 9 with a finger, which is less steady. */
  slop?: number
  /** The pointer has moved far enough to be a drag, not a click. Return `false` to leave this one alone. */
  start?: (drag: Drag) => boolean | void
  move: (drag: Drag) => void
  /** Also called when the browser takes the pointer away, which is `cancelled`, with the drag as it was at the last move. */
  end: (drag: Drag, cancelled: boolean) => void
}

const slopOf = ({ pointerType }: PointerEvent) => pointerType === 'mouse' ? 4 : 9
/** The speed on release is that of the last moments: a pointer that stopped before it was lifted has none. */
const RECENT = 80

/**
 * Follows a pointer that is pressed on an element, wherever it goes, and returns a function that stops that.
 * Give the element a `touch-action`, or a finger scrolls the page instead.
 */
export function onDrag(element: HTMLElement, { slop, start, move, end }: DragOptions) {
  let release: (() => void) | undefined

  function onPointerdown(down: PointerEvent) {
    /** With Ctrl, it opens the context menu on a Mac. */
    if (release || down.button !== 0 || down.ctrlKey || !down.isPrimary)
      return

    let dragging = false
    let samples = [down]

    function drag(event: PointerEvent): Drag {
      const [first] = samples = [...samples.filter(sample => event.timeStamp - sample.timeStamp < RECENT), event]
      const time = event.timeStamp - first!.timeStamp || 1
      return {
        x: event.clientX - down.clientX,
        y: event.clientY - down.clientY,
        velocityX: (event.clientX - first!.clientX) / time,
        velocityY: (event.clientY - first!.clientY) / time,
        event,
      }
    }

    function onPointermove(event: PointerEvent) {
      if (event.pointerId !== down.pointerId)
        return
      /** It was released where the page does not hear of it, as in a menu of the system. */
      if (!event.buttons)
        return letGo(event)
      const next = drag(event)
      if (!dragging) {
        if (Math.max(Math.abs(next.x), Math.abs(next.y)) <= (slop ?? slopOf(down)))
          return
        if (start?.(next) === false) {
          release!()
          return
        }
        dragging = true
        element.setPointerCapture(event.pointerId)
      }
      move(next)
    }

    function letGo(event: PointerEvent) {
      if (event.pointerId !== down.pointerId)
        return
      release!()
      if (!dragging)
        return
      /** The click that follows belongs to the drag, not to what is under the pointer. */
      window.addEventListener('click', stopClick, { capture: true, once: true })
      setTimeout(() => window.removeEventListener('click', stopClick, { capture: true }))
      const cancelled = event.type !== 'pointerup'
      end(drag(cancelled ? samples.at(-1)! : event), cancelled)
    }

    release = () => {
      window.removeEventListener('pointermove', onPointermove)
      window.removeEventListener('pointerup', letGo)
      window.removeEventListener('pointercancel', letGo)
      release = undefined
    }
    window.addEventListener('pointermove', onPointermove)
    window.addEventListener('pointerup', letGo)
    window.addEventListener('pointercancel', letGo)
  }

  element.addEventListener('pointerdown', onPointerdown)
  return () => {
    release?.()
    element.removeEventListener('pointerdown', onPointerdown)
  }
}

function stopClick(event: MouseEvent) {
  event.preventDefault()
  event.stopPropagation()
}
