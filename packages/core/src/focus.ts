import type { DeactivateOptions, FocusTrap } from 'focus-trap'
import type { ModalStack, Opener, StackEntry } from './page'
import type { FocusTrapOptions } from './types'
import { createFocusTrap } from 'focus-trap'
import { closest, contains, getActiveElement, hasPage, targetOf, treeOf } from './dom'
import { getPage } from './page'
import { findContaining } from './stack'

/** The element the click that is opening a modal pressed, if any. */
export function lastPress(): Element | null {
  trackPresses()
  const { element } = getPage().press
  return element?.isConnected ? element : null
}

/**
 * Remembers what a click pressed, for the modal it opens: a button that a click does not focus, as in Safari, could not be
 * told otherwise. Called before any click, so that the first modal of the page knows its button too.
 */
export function trackPresses() {
  const { press } = getPage()
  if (press.tracked)
    return
  press.tracked = true
  document.addEventListener('pointerdown', (e) => {
    const target = targetOf(e)
    press.element = target instanceof Element ? closest(target, 'button, a[href], input, select, textarea, summary, [tabindex], [contenteditable]') : null
  }, true)
  document.addEventListener('click', () => {
    const clicked = press.element
    /** Angular renders what the click has changed in a timer of its own, which starts after the first of these two. */
    setTimeout(() => setTimeout(() => {
      /** A busy page runs input before timers, so the next press may come first: only forget the press of this click. */
      if (press.element === clicked)
        press.element = null
    }))
  }, true)
  /** A finger that scrolls the page presses something as well, but no click follows. */
  for (const name of ['keydown', 'pointercancel']) {
    document.addEventListener(name, () => {
      press.element = null
    }, true)
  }
}

/** What is opening a modal or a dialog, unless that is something inside of it. */
export function findOpener(root: Element | undefined): Opener | undefined {
  const element = lastPress() ?? getActiveElement(root)
  return element && !contains(root, element) ? { element, modal: findContaining(getPage().stack, element) } : undefined
}

/**
 * Where the focus goes back to: what opened the modal, or when that is gone with its own modal, what opened that one.
 * Never behind a modal that stays open, where Esc and Tab would not reach it.
 */
function returnTarget(entry: StackEntry, opener: Opener | undefined): HTMLElement | SVGElement | false {
  const { stack, openers } = getPage()
  /** Modals kept mounted can have opened each other in turn, which makes a circle. */
  const passed = new Set<Element | null>()
  while (opener && !(opener.element.isConnected && isActive(stack, opener.modal))) {
    const { modal } = opener
    opener = modal && !passed.has(modal) ? openers.get(modal) : undefined
    passed.add(modal)
  }
  /** Its own trap can end before it closes, with `escapeDeactivates`. */
  const top = stack.active.findLast(other => other !== entry && other.trapsFocus())
  const candidates = top
    ? [opener?.element, getActiveElement(top.element())].filter(el => el && contains(top.element(), el) && isActive(stack, findContaining(stack, el)))
    : [opener?.element]
  return candidates.find(el => el instanceof HTMLElement || el instanceof SVGElement) ?? top?.content?.() ?? false
}

function leadsTo(modal: Element | null | undefined, root: Element) {
  const { openers } = getPage()
  for (const passed = new Set<Element>(); modal && !passed.has(modal); modal = openers.get(modal)?.modal) {
    if (modal === root)
      return true
    passed.add(modal)
  }
  return false
}

/** What had the focus gets it back. focus-trap also selects the text of an input, which the next key would replace. */
function giveBack(element: HTMLElement | SVGElement, { preventScroll }: FocusTrapOptions) {
  if (!(element instanceof HTMLInputElement))
    return element
  element.focus({ preventScroll: !!preventScroll })
  /** One that got disabled does not take it: focus-trap looks for another one then. */
  return isFocused(element) ? false : element
}

function isFocused(element: Element) {
  return (element.getRootNode() as Document | ShadowRoot).activeElement === element
}

/** The page itself always is. */
function isActive({ active }: ModalStack, modal: Element | null) {
  return !modal || active.some(entry => entry.element() === modal)
}

export function createFocus(entry: StackEntry, focusTrap: () => false | FocusTrapOptions | undefined) {
  let trap: FocusTrap | undefined
  let trapped: HTMLElement | undefined
  let opener: Opener | undefined
  /** What had the focus in this modal when another one opened on top. */
  let left: Element | null = null
  let covered = false
  /** The trap is to start in the next frame, or once no modal covers this one. */
  let waiting = false
  /** Until the timer has run in which focus-trap gives the focus back. */
  let returning = false

  /** The trap that starts last has the keyboard, so the one of a covered modal waits. */
  function activate() {
    const root = entry.element()
    if (!waiting || covered || !root || !hasPage())
      return
    waiting = false
    rememberFor(root)
    trapped = root
    const tree = treeOf(root)
    /** From inside a closed shadow root the trap does not hear that the focus goes elsewhere. */
    if (tree instanceof ShadowRoot)
      document.addEventListener('focusin', regain)
    const { initialFocus, ...others } = focusTrap() || {}
    let asked = false
    left = null
    trap = createFocusTrap(root, {
      /** Outside clicks must still reach clickToClose and an interactive background. */
      allowOutsideClick: true,
      /** Esc belongs to escToClose. */
      escapeDeactivates: false,
      /** focus-trap falls back to this when an initialFocus selector matches nothing, and throws without it. */
      fallbackFocus: () => entry.content?.() ?? root,
      setReturnFocus(previous) {
        const target = returnTarget(entry, opener) || previous
        /** Asked for the target of this one, long before it gets the focus. */
        return others.checkCanReturnFocus ? target : giveBack(target, others)
      },
      /** Controls inside a web component of the content are tab stops too. */
      tabbableOptions: { getShadowRoot: true },
      document: tree as Document,
      ...others,
      /** Also asked when the modal above has closed: the focus stays in this one then, or comes back to where it was. */
      initialFocus() {
        if (covered || !hasPage())
          return false
        const last = left
        left = null
        const focused = getActiveElement(root)
        /** focus-trap does not find it itself where the modal is in a shadow root. */
        const inside = contains(root, focused) ? focused as HTMLElement : undefined
        if (asked && inside)
          return inside
        if (last instanceof HTMLElement && contains(root, last))
          return giveBack(last, others)
        asked = true
        const target = typeof initialFocus === 'function' ? initialFocus() : initialFocus
        /** focus-trap itself looks for a selector in the whole page. */
        return (typeof target === 'string' ? root.querySelector<HTMLElement>(target) ?? target : target) ?? inside
      },
    })
    trap.activate()
  }

  function rememberFor(root: HTMLElement) {
    if (opener)
      getPage().openers.set(root, opener)
  }

  function end(options?: DeactivateOptions) {
    document.removeEventListener('focusin', regain)
    trap?.deactivate(options)
    trap = undefined
  }

  /** An element that is moved in the page loses the focus. */
  function regain() {
    const root = entry.element()
    if (trap?.active && !trap.paused && !contains(root, getActiveElement(root)))
      entry.content?.()?.focus()
  }

  return {
    /** Called before the modal renders: content that focuses itself would pass for what opened it. */
    rememberOpener() {
      if (focusTrap() === false)
        return
      /** Opened again while it was closing, the focus can still be inside: it keeps where it opened from before. */
      const root = entry.element()
      const next = findOpener(root)
      /** Two that stay mounted and open each other in turn: the way back to the page is the one of the first time. */
      if (next && !(root && leadsTo(next.modal, root)))
        opener = next
    },
    focus() {
      const root = entry.element()
      if (!root || focusTrap() === false)
        return
      rememberFor(root)
      waiting = true
      /** After the timer in which a modal that closed in the same moment gives the focus back: focus-trap 8 drops that once the next trap has started. */
      requestAnimationFrame(() => setTimeout(activate))
    },
    blur() {
      const root = entry.element()
      /** What has the focus before the trap starts gives it back like any other: an input with `autofocus`, or what another modal gave it back to. */
      if (contains(root, getActiveElement(root)))
        activate()
      /** A trap activated after close() would pause the parent modal's trap and lose focus once this modal's element is removed. */
      waiting = false
      if (!trap)
        return
      returning = true
      end()
      setTimeout(() => returning = false)
    },
    /** An app that moves the focus once the modal has closed would lose it again to what opened the modal. */
    afterReturn(callback: () => void) {
      if (returning)
        setTimeout(callback)
      else
        callback()
    },
    /** Some frameworks can only move a modal to another place by rendering it again there. */
    follow() {
      const root = entry.element()
      if (!trap || !root || root === trapped)
        return
      end({ returnFocus: false })
      waiting = true
      activate()
    },
    regain,
    /** The trap of a modal under a dialog would keep Tab from moving inside the dialog. */
    setCovered(next: boolean) {
      if (covered === next)
        return
      covered = next
      if (!covered) {
        trap?.unpause()
        activate()
      }
      else if (trap) {
        left = getActiveElement(entry.element())
        trap.pause()
      }
    },
  }
}
