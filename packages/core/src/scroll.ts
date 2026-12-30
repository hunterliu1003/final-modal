import { isScrollLocked, lockScroll, unlockCopy, unlockScroll } from '@final-modal/scroll-lock'
import { parentOf } from './dom'

/** The scroll locks of one modal. Locks are reference counted: a modal releases exactly the ones it took. */
export function createScrollHold(root: () => HTMLElement | undefined) {
  let held: HTMLElement[] = []

  function release() {
    held.forEach(el => unlockScroll(el))
    held = []
  }

  return {
    hold(reserveScrollBarGap: boolean) {
      /** A navigation of Astro or Turbo that keeps the modal gives the page a new `<body>`. */
      if (held.length && held.every(el => el.isConnected))
        return
      release()
      held = [...pageScrollers(), ...scrollContainers(root())]
      held.forEach(el => lockScroll(el, { reserveScrollBarGap }))
    },
    release,
  }
}

/** For a modal in a copy of the page, such as the one that Turbo Drive keeps for the way back: it holds none of the locks there. */
export function unlockCopies(root: HTMLElement) {
  for (let parent = parentOf(root); parent; parent = parentOf(parent))
    unlockCopy(parent)
}

/** The page scrolls by the overflow of `<body>` only while `<html>` has none of its own. */
function pageScrollers() {
  const { documentElement, body } = document
  if (!hasOverflow(documentElement))
    return [body]
  return hasOverflow(body) && body.scrollHeight > body.clientHeight ? [documentElement, body] : [documentElement]
}

function hasOverflow(el: Element) {
  const { overflowX, overflowY } = getComputedStyle(el)
  return overflowX !== 'visible' || overflowY !== 'visible'
}

/** A modal that is not moved to the body can sit in a scroll container, which would scroll behind it too. */
function scrollContainers(el: HTMLElement | undefined) {
  const containers: HTMLElement[] = []
  for (let parent = el && parentOf(el); parent && parent !== document.body; parent = parentOf(parent)) {
    const { overflowX, overflowY } = getComputedStyle(parent)
    /** A container another modal locked computes as hidden, yet this modal needs its own lock on it. */
    if (isScrollLocked(parent) || [overflowX, overflowY].some(overflow => overflow === 'auto' || overflow === 'scroll'))
      containers.push(parent)
  }
  return containers
}
