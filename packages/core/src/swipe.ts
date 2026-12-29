import type { ModalOptions, SwipeDirection } from './types'
import { clamp, noop } from './utils'

/** Sign of the content offset while the finger moves toward each closing direction. */
const OFFSET_SIGN: Record<SwipeDirection, number> = { up: 1, down: -1, left: 1, right: -1, none: 0 }
const LIMIT_DISTANCE = 0.1
const LIMIT_SPEED = 300
/** Pixels a quick swipe takes at least: a click with an unsteady hand moves too. */
const QUICK_DISTANCE = 5

export interface SwipeState {
  swiping: boolean
  /** How far the content is moved against the axis, in pixels. */
  swipeOffset: number
}

export function createSwipe(config: {
  /** The element a swipe starts on: the content, or the banner when only that one swipes. */
  element: () => HTMLElement | undefined
  /** What follows the finger. */
  content: () => HTMLElement | undefined
  options: () => ModalOptions
  update: (state: Partial<SwipeState>) => void
  close: () => void
}) {
  const { element, content, options, update, close } = config
  const closing = () => options().swipeToClose ?? 'none'
  const threshold = () => options().threshold ?? 0

  let start = { x: 0, y: 0 }
  let end = start
  let swiping = false
  let offset = 0
  let startedAt = 0
  let allowed = false
  let selecting = false
  /** A link, an image or selected text went with the mouse: the browser does not tell when the button is released then. */
  let dragged = false
  /** Only a swipe still heading toward the closing direction when released may close. */
  let headingOut = true
  let stop = noop

  function move(next: number) {
    if (next === offset)
      return
    headingOut = OFFSET_SIGN[closing()] * (next - offset) > 0
    offset = next
    update({ swipeOffset: next })
  }

  function setSwiping(next: boolean) {
    swiping = next
    update({ swiping: next })
  }

  function onStart(e: MouseEvent | TouchEvent) {
    start = end = position(e)
    startedAt = Date.now()
    allowed = canSwipe(e.composedPath(), element(), closing())
    dragged = false
    stop()
    const events = new AbortController()
    const passive = { passive: true, signal: events.signal }
    stop = () => events.abort()
    document.addEventListener('selectionchange', onSelectionChange, passive)
    /** On window: a mouse that leaves the element keeps moving and is released somewhere else. */
    window.addEventListener('mousemove', onMove, passive)
    window.addEventListener('touchmove', onMove, passive)
    window.addEventListener('mouseup', onEnd, passive)
    window.addEventListener('touchend', onEnd, passive)
    window.addEventListener('touchcancel', onEnd, passive)
    window.addEventListener('dragstart', () => dragged = true, passive)
  }

  function onSelectionChange() {
    selecting = hasSelectionIn(content())
    if (selecting)
      move(0)
  }

  function onMove(e: MouseEvent | TouchEvent) {
    if (dragged && 'buttons' in e && !e.buttons) {
      allowed = false
      onEnd()
      return
    }
    end = position(e)
    if (!swiping && exceedsThreshold())
      setSwiping(true)
    if (!swiping || !allowed || selecting || direction() !== closing())
      return
    move(OFFSET_SIGN[closing()] * (clamp(length(), 0, size()) - threshold()))
  }

  function onEnd() {
    stop()
    if (!swiping)
      return
    const far = length() > LIMIT_DISTANCE * size()
    const fast = Date.now() - startedAt <= LIMIT_SPEED && length() > QUICK_DISTANCE
    const closes = !selecting && headingOut && allowed && direction() === closing() && (far || fast)
    setSwiping(false)
    if (closes)
      close()
    else if (!selecting)
      move(0)
    selecting = false
  }

  function vertical() {
    return closing() === 'up' || closing() === 'down'
  }

  function length() {
    return Math.abs(vertical() ? start.y - end.y : start.x - end.x)
  }

  function size() {
    return (vertical() ? content()?.offsetHeight : content()?.offsetWidth) || 0
  }

  function exceedsThreshold() {
    return Math.max(Math.abs(start.x - end.x), Math.abs(start.y - end.y)) >= threshold()
  }

  function direction(): SwipeDirection {
    if (!exceedsThreshold())
      return 'none'
    const x = start.x - end.x
    const y = start.y - end.y
    if (Math.abs(x) > Math.abs(y))
      return x > 0 ? 'left' : 'right'
    return y > 0 ? 'up' : 'down'
  }

  return {
    onStart,
    reset: () => move(0),
    stop: () => stop(),
  }
}

function position(e: TouchEvent | MouseEvent) {
  const { clientX: x, clientY: y } = 'targetTouches' in e ? e.targetTouches[0] : e
  return { x, y }
}

/** Selecting text inside the modal holds the swipe so that text can be selected; a selection elsewhere on the page must not. */
function hasSelectionIn(el: HTMLElement | undefined) {
  const selection = window.getSelection()
  if (!el || !selection || selection.isCollapsed)
    return false
  for (let i = 0; i < selection.rangeCount; i++) {
    const range = selection.getRangeAt(i)
    /** A mouse drag from the swipe banner selects it without any text, which is no text selection to wait for. */
    if (range.intersectsNode(el) && range.toString().trim())
      return true
  }
  return false
}

/** Swiping may only start where nothing can scroll further in the closing direction, up to the swipe element. */
function canSwipe(path: EventTarget[], swipeEl: HTMLElement | undefined, direction: SwipeDirection): boolean {
  for (const el of path) {
    if (el instanceof Element && (['INPUT', 'TEXTAREA'].includes(el.tagName) || !scrolledToEdge(el, direction)))
      return false
    if (el === swipeEl)
      return true
  }
  return false
}

/** Scroll positions are fractional on a zoomed page, the sizes are not. */
function scrolledToEdge(el: Element, direction: SwipeDirection) {
  switch (direction) {
    case 'up': return el.scrollTop + el.clientHeight > el.scrollHeight - 1
    case 'left': return el.scrollLeft + el.clientWidth > el.scrollWidth - 1
    case 'down': return el.scrollTop === 0
    case 'right': return el.scrollLeft === 0
    default: return false
  }
}
