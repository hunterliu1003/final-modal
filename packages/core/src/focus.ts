import type { FocusTrap } from 'focus-trap'
import type { ModalStack, Opener, StackEntry } from './page'
import type { FocusTrapOptions } from './types'
import { createFocusTrap } from 'focus-trap'
import { closest, contains, getActiveElement, targetOf } from './dom'
import { getPage } from './page'
import { findContaining } from './stack'

/** The element the click that is opening a modal pressed, if any. */
export function lastPress(): Element | null {
  trackPresses()
  const { element } = getPage().press
  return element?.isConnected ? element : null
}

/**
 * Remembers what a click pressed: until the modal's trap activates a frame later, the trap of the modal below still holds
 * the focus and pulls it back out of a modal opened just before. Called before any click, so that the first modal of the
 * page knows the button that opened it, even one that does not keep the focus.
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
  document.addEventListener('keydown', () => {
    press.element = null
  }, true)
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
    ? [opener?.element, getActiveElement()].filter(el => el && contains(top.element(), el) && isActive(stack, findContaining(stack, el)))
    : [opener?.element]
  return candidates.find(el => el instanceof HTMLElement || el instanceof SVGElement) ?? top?.content?.() ?? false
}

/** The page itself always is. */
function isActive({ active }: ModalStack, modal: Element | null) {
  return !modal || active.some(entry => entry.element() === modal)
}

/**
 * Modals that open together ask in the order in which their framework runs effects, often the ones inside first. In the order
 * of the stack, the trap of the topmost comes last and pauses the others. Each frame callback activates one: one that throws
 * does not keep the others from it.
 */
function activateInOrder(entry: StackEntry, activate: () => void) {
  const { activations, stack } = getPage()
  activations.set(entry, activate)
  requestAnimationFrame(() => {
    const next = stack.opened.find(entry => activations.has(entry))
    if (!next)
      return
    const activateNext = activations.get(next)!
    activations.delete(next)
    activateNext()
  })
}

export function createFocus(entry: StackEntry, focusTrap: () => false | FocusTrapOptions | undefined) {
  let trap: FocusTrap | undefined
  let trapped: HTMLElement | undefined
  let opener: Opener | undefined
  let covered = false
  /** Until the timer has run in which focus-trap gives the focus back. */
  let returning = false

  function activate() {
    const root = entry.element()
    if (!root)
      return
    rememberFor(root)
    trapped = root
    const { initialFocus, ...others } = focusTrap() || {}
    let asked = false
    trap = createFocusTrap(root, {
      trapStack: getPage().traps,
      /** Outside clicks must still reach clickToClose and an interactive background. */
      allowOutsideClick: true,
      /** Esc belongs to escToClose. */
      escapeDeactivates: false,
      /** focus-trap falls back to this when an initialFocus selector matches nothing, and throws without it. */
      fallbackFocus: () => entry.content?.() ?? root,
      setReturnFocus: previous => returnTarget(entry, opener) || previous,
      /** Controls inside a web component of the content are tab stops too. */
      tabbableOptions: { getShadowRoot: true },
      ...others,
      /** Also asked when the modal above has closed: the focus stays where it is in this one then. */
      initialFocus() {
        if (covered)
          return false
        if (asked && contains(root, getActiveElement()))
          return
        asked = true
        return typeof initialFocus === 'function' ? initialFocus() : initialFocus
      },
    })
    trap.activate()
    if (covered)
      trap.pause()
  }

  function rememberFor(root: HTMLElement) {
    if (opener)
      getPage().openers.set(root, opener)
  }

  return {
    /** Called before the modal renders: content that focuses itself would pass for what opened it. */
    rememberOpener() {
      if (focusTrap() === false)
        return
      const element = lastPress() ?? getActiveElement()
      /** Opened again while it was closing, the focus can still be inside: it keeps where it opened from before. */
      if (element && !contains(entry.element(), element))
        opener = { element, modal: findContaining(getPage().stack, element) }
    },
    focus() {
      const root = entry.element()
      if (!root || focusTrap() === false)
        return
      rememberFor(root)
      activateInOrder(entry, activate)
    },
    blur() {
      /** A trap activated after close() would pause the parent modal's trap and lose focus once this modal's element is removed. */
      getPage().activations.delete(entry)
      if (!trap)
        return
      returning = true
      trap.deactivate()
      trap = undefined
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
      trap.deactivate({ returnFocus: false })
      activate()
    },
    /** An element that is moved in the page loses the focus. */
    regain() {
      if (trap?.active && !trap.paused && !contains(entry.element(), getActiveElement()))
        entry.content?.()?.focus()
    },
    /** The trap of a modal under a dialog would keep Tab from moving inside the dialog. */
    setCovered(next: boolean) {
      if (covered === next)
        return
      covered = next
      if (covered)
        trap?.pause()
      else
        trap?.unpause()
    },
  }
}
