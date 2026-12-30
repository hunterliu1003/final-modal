import { closest, contains, targetOf } from './dom'
import { getPage } from './page'
import { findContaining } from './stack'

/** Taps no more milliseconds and pixels apart are a double one. WebKit gives each of them a `detail` of 1. */
const DOUBLE_TAP = { time: 400, distance: 30 }

/** What can go together with the item in it that opens a modal, often before that is open. */
export const POPUPS = 'dialog, [popover], [role=dialog], [role=listbox], [role=menu]'

/** The element the click that is opening a modal pressed, if any. */
export function lastPress(): Element | null {
  trackPresses()
  const { element } = getPage().press
  return element?.isConnected ? element : null
}

/** Whether the press in progress is the second one of a double click that something else was meant for. */
export function isStray(): boolean {
  return getPage().press.stray
}

/**
 * Remembers what a click pressed, for the modal it opens: a button that a click does not focus, as in Safari, could not be
 * told otherwise. Called before any click, so that the first modal of the page knows its button too.
 */
export function trackPresses() {
  const { press, stack, trail } = getPage()
  if (press.tracked)
    return
  press.tracked = true
  /** The modal that the last click was in, or `null` in the page. After one outside of a modal, the next is for what is behind it. */
  let last: Element | null | undefined
  let tapping = false
  let tap = { time: Number.NEGATIVE_INFINITY, x: 0, y: 0 }

  /** The second click of a double one is not for what the first one has put on top, or uncovered. */
  function follow(e: MouseEvent, again: boolean) {
    const target = targetOf(e) as Element
    const modal = findContaining(stack, target)
    const isOutside = target === modal
    press.stray = again && isElsewhere(modal)
    /** The third one counts, such as in steps that are a modal each, but does not close what has just opened. */
    if (!press.stray || !isOutside)
      last = isOutside ? undefined : modal
  }

  function isElsewhere(modal: Element | null) {
    return last !== undefined && last !== modal
  }

  function visit(element: EventTarget | null) {
    if (!(element instanceof Element))
      return
    const popup = closest(element, POPUPS)
    if (popup && trail.last && !contains(popup, trail.last))
      trail.origins.set(popup, trail.last)
    trail.last = element
  }

  /** Once what it opens has opened. */
  function forget() {
    const pressed = press.element
    /** Angular renders what the click has changed in a timer of its own, which starts after the first of these two. */
    setTimeout(() => setTimeout(() => {
      /** A busy page runs input before timers, so the next press may come first: only forget the press of this click. */
      if (press.element === pressed)
        press.element = null
    }))
  }

  document.addEventListener('focusin', e => visit(targetOf(e)), true)
  document.addEventListener('pointerdown', (e) => {
    const target = targetOf(e)
    press.element = target instanceof Element ? closest(target, 'button, a[href], input, select, textarea, summary, [tabindex], [contenteditable]') : null
    visit(press.element ?? target)
    tapping = e.pointerType === 'touch' || e.pointerType === 'pen'
    if (!tapping)
      return
    const { timeStamp: time, clientX: x, clientY: y } = e
    follow(e, time - tap.time < DOUBLE_TAP.time && Math.hypot(x - tap.x, y - tap.y) < DOUBLE_TAP.distance)
    tap = { time, x, y }
  }, true)
  document.addEventListener('mousedown', (e) => {
    if (!tapping)
      follow(e, e.detail > 1)
    /** The browser sends the events of a mouse after a tap, also when a modal has opened under the finger since it came down. */
    else if (isElsewhere(findContaining(stack, targetOf(e) as Element)))
      press.stray = true
    /** It would take the focus along. */
    if (press.stray)
      e.preventDefault()
  }, true)
  document.addEventListener('click', (e) => {
    /** Not one by the keyboard, or by a script. */
    if (press.stray && e.detail > 0) {
      e.preventDefault()
      e.stopImmediatePropagation()
    }
    press.stray = false
    forget()
  }, true)
  /** The other buttons of the mouse, and a long press. */
  document.addEventListener('auxclick', forget, true)
  document.addEventListener('contextmenu', forget, true)
  /** A finger that scrolls the page presses something as well, but no click follows. */
  for (const name of ['keydown', 'pointercancel']) {
    document.addEventListener(name, () => {
      press.element = null
      press.stray = false
    }, true)
  }
}
