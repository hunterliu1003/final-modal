import type { ModalOptions, SwipeDirection } from './types'
import { contains, on, targetOf } from './dom'
import { getPage } from './page'
import { findContaining } from './stack'
import { clamp, noop } from './utils'

/** The axis of each direction, and which way on it the content goes out. */
const WAYS = { up: ['y', -1], down: ['y', 1], left: ['x', -1], right: ['x', 1] } as const
/** Out by more than this share of its size, the content closes when it is let go. */
const FAR = 0.1
/** A swipe that took no more milliseconds closes wherever it ends. */
const QUICK = 300
/** A press that moves no more pixels is a click: a hand is not steady. */
const SLIP = 9
/** Milliseconds the content takes back to its place. */
const WAY_BACK = 300

export interface SwipeState {
  /** Whether a finger or the mouse holds the content. */
  swiping: boolean
  /** How far the content is from its place along the axis it is swiped on, in pixels. */
  swipeOffset: number
  /** The same as a share of its size, from 0 to 1. */
  swipeProgress: number
}

export function createSwipe({ element, content, options, update, close }: {
  /** The element a swipe starts on: the content, or the banner when only that one swipes. */
  element: () => HTMLElement | undefined
  /** What follows the finger. */
  content: () => HTMLElement | undefined
  options: () => ModalOptions
  update: (state: Partial<SwipeState>) => void
  close: () => void
}) {
  const closing = () => options().swipeToClose ?? 'none'

  let holding = false
  /** How far the content is out, in pixels. */
  let distance = 0
  let sign = 1
  /** Whether its last move took it further out. */
  let goesOut = false
  let frame = 0
  let stop = noop
  let onTouchmove: (e: TouchEvent) => void = noop

  function place(next: number) {
    if (next === distance)
      return
    goesOut = next > distance
    distance = next
    update({ swipeOffset: next && sign * next, swipeProgress: next && next / size() })
  }

  function size() {
    const el = content()
    return (closing() === 'left' || closing() === 'right' ? el?.offsetWidth : el?.offsetHeight) || 1
  }

  function hold(next: boolean) {
    if (next === holding)
      return
    holding = next
    update({ swiping: next })
  }

  /** Takes the content back to its place from wherever it is, by script: a press can stop it on its way. */
  function goBack() {
    if (!distance)
      return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      place(0)
      return
    }
    const from = distance
    let start: number | undefined
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(function step(now) {
      start ??= now
      const left = 1 - Math.min((now - start) / WAY_BACK, 1)
      place(from * left ** 3)
      if (left)
        frame = requestAnimationFrame(step)
    })
  }

  /** The content stays where it is. */
  function letGo() {
    stop()
    if (frame)
      cancelAnimationFrame(frame)
    hold(false)
  }

  function giveUp() {
    letGo()
    goBack()
  }

  function onPress(e: MouseEvent | TouchEvent) {
    const swiped = element()
    if (!swiped || e.currentTarget !== swiped)
      return
    if (holding)
      giveUp()
    stop()
    const direction = closing()
    if (direction === 'none' || !isSingle(e) || isZoomedIn() || !canSwipe(e.composedPath(), swiped, direction) || isInAnother(e, swiped))
      return

    listenToTouches(swiped)
    const [axis, way] = WAYS[direction]
    const start = position(e)
    const startedAt = Date.now()
    const { threshold = 0 } = options()
    /** Caught on its way back, the content goes on from there. */
    const caughtAt = distance
    let decided: 'x' | 'y' | undefined
    /** How far the pointer is out, and was at most. */
    let out = 0
    let furthest = 0
    let selecting = false
    /** A link, an image or selected text went with the mouse: the browser does not tell when the button is released then. */
    let dragged = false

    sign = way
    cancelAnimationFrame(frame)
    if (caughtAt)
      hold(true)

    function onMove(e: MouseEvent | TouchEvent) {
      if (dragged && 'buttons' in e && !e.buttons) {
        giveUp()
        return
      }
      const { x, y } = position(e)
      const moved = { x: x - start.x, y: y - start.y }
      const along = Math.abs(moved.x) > Math.abs(moved.y) ? 'x' : 'y'
      /** Where it goes in the beginning counts: later it may drift, or turn around. */
      if (Math.abs(moved[along]) > SLIP)
        decided ??= along
      if ((decided ?? along) !== axis) {
        if (decided)
          giveUp()
        return
      }

      out = way * moved[axis]
      furthest = Math.max(furthest, out)
      if (out > 0 && out >= threshold)
        hold(true)
      if (selecting)
        return
      if ('touches' in e && e.cancelable && (holding || out > 0))
        e.preventDefault()
      if (holding)
        place(clamp(caughtAt + out - (caughtAt ? 0 : threshold), 0, size()))
    }

    function onRelease(e: Event) {
      const isClick = !holding || furthest <= SLIP
      const closes = !isClick && goesOut && !selecting && closing() === direction
        && (caughtAt + out > FAR * size() || Date.now() - startedAt <= QUICK)
      letGo()
      if (!isClick) {
        getPage().press.element = null
        if (e.type === 'mouseup')
          swallowClick(view)
      }
      if (closes)
        close()
      else
        goBack()
    }

    /** The ones of an iframe when the modal is in there. */
    const { ownerDocument } = swiped
    const view = ownerDocument.defaultView!
    const passive = { passive: true }
    /** On window: a mouse that leaves the element keeps moving and is released somewhere else. */
    const stops = [
      on(view, 'mousemove', onMove, passive),
      on(view, 'mouseup', onRelease, passive),
      on(view, 'touchend', onRelease, passive),
      on(view, 'touchcancel', giveUp, passive),
      /** Another finger, anywhere: this is no swipe any more. Captured, or it would hear of this one. */
      on(view, 'touchstart', giveUp, { passive: true, capture: true }),
      on(view, 'dragstart', () => dragged = true, passive),
      on(ownerDocument, 'selectionchange', () => {
        selecting = hasSelectionIn(content())
        if (selecting)
          place(0)
      }, passive),
    ]
    /** Pressed beside the text, the mouse would select it, and what it passes in the page behind. The text of a banner is there to be dragged. */
    if (!('touches' in e) && !(swiped === content() ? isOnText(e) : isEditable(e)))
      stops.push(on(view, 'selectstart', e => e.preventDefault()))
    onTouchmove = onMove
    stop = () => {
      stops.splice(0).forEach(stop => stop())
      onTouchmove = noop
    }
  }

  const listening = new WeakSet<HTMLElement>()

  /** A browser waits for a listener that is not passive before it scrolls, so only one that needs it gets one. */
  function listenToTouches(element: HTMLElement) {
    if (listening.has(element))
      return
    listening.add(element)
    element.addEventListener('touchmove', e => onTouchmove(e), { passive: false })
  }

  return {
    listen(target: HTMLElement) {
      if (closing() !== 'none' && target === element())
        listenToTouches(target)
      return [
        on(target, 'mousedown', onPress, { passive: true }),
        on(target, 'touchstart', onPress, { passive: true }),
      ]
    },
    goBack,
    letGo,
    reset() {
      letGo()
      place(0)
    },
  }
}

/** The left button, or one finger: two zoom. */
function isSingle(e: MouseEvent | TouchEvent) {
  return 'touches' in e ? e.touches.length === 1 : e.button === 0 && !e.ctrlKey
}

/** By two fingers: one looks around then. */
function isZoomedIn() {
  return !!window.visualViewport && window.visualViewport.scale > 1.01
}

/** A modal or dialog that is rendered inside the content is not part of it. */
function isInAnother(e: Event, swiped: Element) {
  const modal = findContaining(getPage().stack, targetOf(e) as Element)
  return !!modal && !contains(modal, swiped)
}

/** The click that ends a swipe with the mouse is not meant for what is under it. */
function swallowClick(view: Window) {
  setTimeout(on(view, 'click', (e) => {
    e.preventDefault()
    e.stopPropagation()
  }, { capture: true }))
}

function position(e: TouchEvent | MouseEvent) {
  const { clientX: x, clientY: y } = 'targetTouches' in e ? e.targetTouches[0] : e
  return { x, y }
}

/** Selecting text inside the modal holds the swipe so that text can be selected; a selection elsewhere on the page must not. */
function hasSelectionIn(el: HTMLElement | undefined) {
  const selection = el?.ownerDocument.getSelection()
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

/** Up to half a line away from it as well: between two lines, a press is on none of them. */
function isOnText(e: MouseEvent) {
  const target = targetOf(e) as HTMLElement
  const texts = document.createTreeWalker(target, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  while (texts.nextNode()) {
    range.selectNode(texts.currentNode)
    /** jsdom has no layout, nor this method. */
    for (const { left, right, top, bottom, height } of range.getClientRects?.() ?? []) {
      if (Math.max(left - e.clientX, e.clientX - right, top - e.clientY, e.clientY - bottom) <= height / 2)
        return true
    }
  }
  return isEditable(e)
}

function isEditable(e: MouseEvent) {
  return (targetOf(e) as HTMLElement).isContentEditable
}

/** Swiping may only start where nothing can scroll further in the closing direction, up to the swipe element. */
function canSwipe(path: EventTarget[], swipeEl: HTMLElement | undefined, direction: SwipeDirection): boolean {
  for (const el of path) {
    if (isElement(el) && (isDragged(el) || !scrolledToEdge(el, direction)))
      return false
    if (el === swipeEl)
      return true
  }
  return false
}

/** One of an iframe is no `Element` of this window. */
function isElement(node: EventTarget): node is Element {
  return 'matches' in node
}

/** A field whose text a drag selects, or a slider. */
function isDragged(el: Element) {
  return el.matches('textarea, input:not([type=button], [type=checkbox], [type=radio], [type=reset], [type=submit])')
}

/** Scroll positions are fractional on a zoomed page and the sizes are rounded, so a pixel from the edge counts as at it. */
function scrolledToEdge(el: Element, direction: SwipeDirection) {
  const { overflowX, overflowY, direction: writing } = getComputedStyle(el)
  const [axis] = direction === 'none' ? [] : WAYS[direction]
  if (!['auto', 'scroll'].includes(axis === 'x' ? overflowX : overflowY))
    return true
  const { scrollTop, scrollWidth, scrollHeight, clientWidth, clientHeight } = el
  /** From right to left, scrollLeft is 0 at the right edge and negative from there. */
  const fromLeft = el.scrollLeft + (writing === 'rtl' ? scrollWidth - clientWidth : 0)
  switch (direction) {
    case 'up': return scrollTop + clientHeight >= scrollHeight - 1
    case 'left': return fromLeft + clientWidth >= scrollWidth - 1
    case 'down': return scrollTop <= 1
    case 'right': return fromLeft <= 1
    default: return false
  }
}
