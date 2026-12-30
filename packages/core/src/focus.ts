import type { DeactivateOptions, FocusTrap } from 'focus-trap'
import type { ModalStack, Opener, StackEntry } from './page'
import type { FocusTrapOptions } from './types'
import type { AfterRender } from './utils'
import { createFocusTrap } from 'focus-trap'
import { closest, contains, findAll, getActiveElement, hasPage, isShown, parentOf, refocus, treeOf } from './dom'
import { getPage } from './page'
import { lastPress, POPUPS } from './press'
import { findContaining } from './stack'

/** What is opening a modal or a dialog, unless that is something inside of it. */
export function findOpener(root: Element | undefined): Opener | undefined {
  const element = lastPress() ?? getActiveElement(root)
  if (!element || contains(root, element))
    return undefined
  if (element !== document.body)
    return openerFrom(element)
  /** The item of a menu, which has closed before the modal opens. */
  const { last } = getPage().trail
  return (last && closedPopupOf(last) ? openerFrom(last) : findReplaced()) ?? openerFrom(element)
}

function openerFrom(element: Element): Opener {
  return { element, modal: modalOf(element) }
}

function closedPopupOf(element: Element): Element | undefined {
  const popup = closest(element, POPUPS)
  return popup && !isShown(popup) && popup !== modalOf(element) ? popup : undefined
}

/** Also one that has closed since the element was pressed, and stays in the page. */
function modalOf(element: Element): Element | null {
  const { stack, openers } = getPage()
  let closed: Element | undefined = element
  while (closed && !openers.has(closed))
    closed = parentOf(closed)
  return findContaining(stack, element) ?? closed ?? null
}

/** Nothing has the focus when a modal is taken away and another one opens in the same change. That one is opened by what opened the first one. */
function findReplaced(): Opener | undefined {
  const { stack, returning } = getPage()
  /** React only tells a moment later that the first one is gone. */
  return returning ?? stack.active.findLast(entry => !entry.element()?.isConnected)?.opener
}

/**
 * Where the focus goes back to: what opened the modal, or when that is gone with a menu or with its own modal, what opened that.
 * Never behind a modal that stays open, where Esc and Tab would not reach it.
 */
export function returnTarget(entry: StackEntry): HTMLElement | SVGElement | false {
  const { stack, openers, trail } = getPage()
  let { opener } = entry
  /** Modals kept mounted can have opened each other in turn, which makes a circle. */
  const passed = new Set<Element | null>()
  while (opener && !(isShown(opener.element) && isActive(stack, opener.modal))) {
    const { element, modal } = opener
    const popup = closedPopupOf(element)
    const origin = popup && !passed.has(popup) && trail.origins.get(popup)
    if (origin)
      opener = openerFrom(origin)
    else
      opener = modal && !passed.has(modal) ? openers.get(modal) : undefined
    passed.add(origin ? popup : modal)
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

/**
 * What had the focus gets it back. Unless told to, focus-trap would scroll the page to it, which may have gone elsewhere by a link
 * in the modal, and it selects the text of an input, which the next key would replace.
 */
function giveBack(element: HTMLElement | SVGElement, { preventScroll = true }: FocusTrapOptions) {
  element.focus({ preventScroll })
  /** One that got disabled does not take it: focus-trap looks for another one then. */
  return isFocused(element) ? false : element
}

/** Whether a frame comes before or after what has the focus. focus-trap would pass it by, and only the browser can move the focus into one. */
function hasFrame(root: Element, position: number) {
  const focused = getActiveElement(root)
  return findAll(root, 'iframe:not([tabindex="-1"])').some(frame => !!focused && !!(focused.compareDocumentPosition(frame) & position)
    && frame.offsetWidth > 1 && frame.offsetHeight > 1 && getComputedStyle(frame).visibility === 'visible')
}

function isFocused(element: Element) {
  return (element.getRootNode() as Document | ShadowRoot).activeElement === element
}

/** The page itself always is. */
function isActive({ active }: ModalStack, modal: Element | null) {
  return !modal || active.some(entry => entry.element() === modal)
}

/** WebKit would scroll the page, and those around an iframe, to what is out of sight only because the modal still comes in. */
function isPartlyOutside(content: Element) {
  const { top, right, bottom, left } = content.getBoundingClientRect()
  return top < 0 || left < 0 || bottom > innerHeight || right > innerWidth
}

/** A larger one is always outside, and may have to scroll to what gets the focus. */
function isComingIn(content: Element) {
  const { width, height } = content.getBoundingClientRect()
  return isPartlyOutside(content) && width <= innerWidth && height <= innerHeight
}

/** The way browsers do it, except that nothing around the content scrolls while that still comes in. */
export function focusInside(content: Element, element: HTMLElement) {
  const comesIn = isComingIn(content)
  element.focus({ preventScroll: comesIn })
  if (!comesIn || !isFocused(element))
    return
  for (let around = parentOf(element); around && contains(content, around); around = parentOf(around)) {
    const inner = element.getBoundingClientRect()
    const outer = around.getBoundingClientRect()
    if (inner.top < outer.top || inner.bottom > outer.bottom)
      around.scrollTop += (inner.top + inner.bottom - outer.top - outer.bottom) / 2
    if (inner.left < outer.left || inner.right > outer.right)
      around.scrollLeft += (inner.left + inner.right - outer.left - outer.right) / 2
  }
}

function focusedIn(root: HTMLElement) {
  const focused = getActiveElement(root)
  return contains(root, focused) ? focused as HTMLElement : undefined
}

/** Also what had it until just now: an element that is hidden or taken off the page loses it before anybody tells. */
export function lastFocusedIn(root: Element | undefined): HTMLElement | undefined {
  return [getActiveElement(root), getPage().trail.last].find((el): el is HTMLElement => el instanceof HTMLElement && contains(root, el))
}

/** Each function is the one that the options have when it is called: those that React gave when the trap started still see the values of that render. */
function follow(options: () => false | FocusTrapOptions | undefined): FocusTrapOptions {
  return Object.fromEntries(Object.entries(options() || {}).map(([name, value]) => [name, typeof value !== 'function'
    ? value
    : (...args: unknown[]) => {
        const latest = (options() || {})[name as keyof FocusTrapOptions] ?? value
        return typeof latest === 'function' ? latest(...args) : latest
      }]))
}

export function createFocus(entry: StackEntry, focusTrap: () => false | FocusTrapOptions | undefined, afterRender: AfterRender) {
  let trap: FocusTrap | undefined
  /** The root while it is open. Most frameworks take it off the page before they tell, or render it again elsewhere. */
  let known: HTMLElement | undefined
  /** Whether focus-trap has asked where the focus is to go: it does so in a timer of its own, right before it moves it. */
  let asked = false
  /** What had the focus in this modal when another one opened on top. */
  let left: Element | null = null
  /** What had it when the page this modal is in was hidden. */
  let kept: Element | null = null
  let covered = false
  /** The trap is to start in the next frame, or once no modal covers this one. */
  let waiting = false
  /** Until the timer has run in which focus-trap gives the focus back. */
  let returning = false

  /** The trap that starts last has the keyboard, so the one of a covered modal waits. */
  function activate(root = entry.element()) {
    if (!waiting || covered || !root || !hasPage())
      return
    waiting = false
    rememberFor(root)
    known = root
    const tree = treeOf(root)
    /** From inside a closed shadow root the trap does not hear that the focus goes elsewhere. */
    if (tree instanceof ShadowRoot)
      document.addEventListener('focusin', regain)
    const { initialFocus, setReturnFocus: _, ...others } = follow(focusTrap)
    asked = false
    left = kept
    kept = null
    trap = createFocusTrap(root, {
      /** Outside clicks must still reach clickToClose and an interactive background. */
      allowOutsideClick: true,
      /** Esc belongs to escToClose. */
      escapeDeactivates: false,
      /** focus-trap falls back to this when an initialFocus selector matches nothing, and throws without it. */
      fallbackFocus: () => contentOrRoot(root),
      setReturnFocus(previous) {
        /** The focus was inside already when the content had focused itself, or the trap started later than the modal. */
        const target = returnTarget(entry) || (!contains(root, previous) && previous)
        /** Also one that came while it was open. */
        const { setReturnFocus } = focusTrap() || {}
        if (setReturnFocus !== undefined)
          return typeof setReturnFocus === 'function' ? setReturnFocus(target || previous) : setReturnFocus
        /** Asked for the target of this one, long before it gets the focus. */
        return others.checkCanReturnFocus || !target ? target : giveBack(target, others)
      },
      /** Controls inside a web component of the content are tab stops too. */
      tabbableOptions: { getShadowRoot: true },
      isKeyForward: e => e.key === 'Tab' && !e.shiftKey && !hasFrame(root, Node.DOCUMENT_POSITION_FOLLOWING),
      isKeyBackward: e => e.key === 'Tab' && e.shiftKey && !hasFrame(root, Node.DOCUMENT_POSITION_PRECEDING),
      document: tree as Document,
      ...others,
      /** Also asked when the modal above has closed: the focus stays in this one then, or comes back to where it was. */
      initialFocus() {
        if (covered || !hasPage())
          return false
        const last = left
        left = null
        const focused = focusedIn(root)
        if (asked && focused)
          return focused
        asked = true
        if (last instanceof HTMLElement && contains(root, last))
          return giveBack(last, others)
        if (initialFocus === undefined && !focused)
          focusContent(others)
        const target = typeof initialFocus === 'function' ? initialFocus() : initialFocus
        /** focus-trap itself looks for a selector in the whole page, and does not see into a shadow root what has the focus. */
        const first = (typeof target === 'string' ? root.querySelector<HTMLElement>(target) ?? target : target) ?? focusedIn(root)
        const content = entry.content?.()
        if (content && first instanceof HTMLElement && !isFocused(first) && !others.preventScroll) {
          focusInside(content, first)
          /** As focus-trap does with what gets the focus from it. */
          if (first instanceof HTMLInputElement)
            first.select()
        }
        return first
      },
    })
    trap.activate()
  }

  /** By default it is the first stop of the Tab key. */
  function focusContent({ preventScroll }: FocusTrapOptions) {
    const content = entry.content?.()
    content?.focus({ preventScroll: !!preventScroll || isPartlyOutside(content) })
  }

  /** In a custom element the content is the page's, which can take it away. */
  function contentOrRoot(root: HTMLElement) {
    const content = entry.content?.()
    return content && contains(root, content) ? content : root
  }

  function rememberFor(root: HTMLElement) {
    if (entry.opener)
      getPage().openers.set(root, entry.opener)
  }

  function end(options?: DeactivateOptions) {
    document.removeEventListener('focusin', regain)
    trap?.deactivate(options)
    trap = undefined
  }

  /** An element that is moved in the page loses the focus. */
  function regain() {
    const root = entry.element()
    if (root && trap?.active && !trap.paused && !contains(root, getActiveElement(root)))
      refocus(contentOrRoot(root))
  }

  return {
    hasStarted: () => !!trap && asked,
    /** Called before the modal renders: content that focuses itself would pass for what opened it. */
    rememberOpener() {
      /** Opened again while it was closing, the focus can still be inside: it keeps where it opened from before. */
      const root = entry.element()
      const next = findOpener(root)
      /** Two that stay mounted and open each other in turn: the way back to the page is the one of the first time. */
      if (next && !(root && leadsTo(next.modal, root)))
        entry.opener = next
      kept = null
    },
    focus() {
      const root = entry.element()
      if (!root)
        return
      rememberFor(root)
      known = root
      if (focusTrap() === false)
        return
      waiting = true
      /** After the timer in which a modal that closed in the same moment gives the focus back: focus-trap 8 drops that once the next trap has started. */
      requestAnimationFrame(() => setTimeout(activate))
    },
    /** Before `blur()` when the modal goes only for as long as its page is hidden. */
    keep() {
      kept = covered ? left : lastFocusedIn(entry.element() ?? known) ?? null
    },
    blur() {
      const root = entry.element() ?? known
      known = undefined
      const focused = root && getActiveElement(root)
      /**
       * What has the focus before the trap starts gives it back like any other: an input with `autofocus`, or what another modal gave it back to.
       * When the modal is off the page already, that has gone with it.
       */
      if (focused && (contains(root, focused) || focused === document.body))
        activate(root)
      /** A trap activated after close() would pause the parent modal's trap and lose focus once this modal's element is removed. */
      waiting = false
      if (!trap)
        return
      const page = getPage()
      const { opener } = entry
      returning = true
      page.returning = opener
      end()
      setTimeout(() => {
        returning = false
        if (page.returning === opener)
          page.returning = undefined
      })
    },
    /** Starts and ends with the option while the modal is open. */
    sync() {
      if (focusTrap() === false) {
        waiting = false
        end({ returnFocus: false })
      }
      else if (!trap && !waiting) {
        waiting = true
        /** The content can take the focus from then on. */
        afterRender(activate)
      }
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
      if (!trap || !root || root === known)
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
