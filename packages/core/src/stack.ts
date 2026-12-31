import type { LifecycleConfig } from './lifecycle'
import type { ModalStack, StackEntry } from './page'
import { contains, getActiveElement, parentOf } from './dom'
import { createStack, getPage } from './page'
import { moveToLast, removeFrom } from './utils'

/** On a server that keeps no list for the request, a modal only knows the ones it is declared in. */
export function stackOf({ modals, parent }: Pick<LifecycleConfig, 'modals' | 'parent'>): ModalStack {
  return modals?.stack ?? (modals?.server ? parent?.stack ?? createStack() : getPage().stack)
}

function isOnPage(entry: StackEntry) {
  const element = entry.element()
  return !element || element.isConnected
}

/** `opening` counts even when it still holds an element of the last time, for a framework that does not take it back. */
function reindex(stack: ModalStack, opening?: StackEntry) {
  stack.opened.filter(entry => entry === opening || isOnPage(entry)).forEach((entry, index) => entry.setIndex(index))
}

/** Tells the modals that what lies above them has changed, or whether that takes the keyboard. */
export function changed(stack: ModalStack) {
  stack.opened.forEach(entry => entry.stackChanged?.())
}

/** Whether a modal on top of this one takes the keyboard from it: as soon as that opens, while its own trap only starts a frame later. */
export function isUnder(stack: ModalStack, entry: StackEntry) {
  const index = stack.active.indexOf(entry)
  return index !== -1 && stack.active.slice(index + 1).some(above =>
    (above.trapsFocus() || above.covers()) && !contains(above.element(), entry.element() ?? null))
}

/** Puts a modal that opens on top of the others, but below what is open inside of it, which React and Solid open first. */
export function pushToStack(stack: ModalStack, entry: StackEntry) {
  const inside = stack.opened.filter(other => other !== entry && contains(entry.element(), other.element() ?? null))
  for (const list of [stack.opened, stack.active]) {
    moveToLast(list, entry)
    inside.filter(other => list.includes(other)).forEach(other => moveToLast(list, other))
  }
  reindex(stack, entry)
  changed(stack)
}

/** A modal that leaves keeps its place until its transition ends, but gives Esc and the overlay back to the one below right away. */
export function leaveStack(stack: ModalStack, entry: StackEntry) {
  removeFrom(stack.active, entry)
  changed(stack)
}

export function removeFromStack(stack: ModalStack, entry: StackEntry) {
  removeFrom(stack.opened, entry)
  removeFrom(stack.active, entry)
  reindex(stack)
  changed(stack)
}

/** A listener on window does not see into a closed shadow root: in there the key went to what has the focus. */
function isPressedIn(root: Element | undefined, path: EventTarget[]) {
  return !!root && (path.includes(root) || (path.includes(document.activeElement!) && contains(root, getActiveElement(root))))
}

/** The modal a key belongs to: the topmost one it was pressed in, unless one above it holds the focus. */
export function findPressed(stack: ModalStack, event: Event): StackEntry | undefined {
  const path = event.composedPath()
  const entries = stack.active.filter(isOnPage).reverse()
  const [top] = entries
  /** Nothing has the focus when the control that had it got disabled: the trap does not notice until the next Tab. */
  if (top?.trapsFocus() && (event.target === document.body || top.awaitsFocus?.()))
    return top
  return entries.find((entry, index) =>
    isPressedIn(entry.element(), path) && !entries.slice(0, index).some(above => above.trapsFocus() || above.covers()))
}

/** The root of the modal an element is in. */
export function findContaining(stack: ModalStack, element: Element): Element | null {
  return stack.opened.map(entry => entry.element()).findLast(root => contains(root, element)) ?? null
}

/** The same, also for one that has closed since. */
export function modalOf(element: Element): Element | null {
  const { stack, openers } = getPage()
  let closed: Element | undefined = element
  while (closed && !openers.has(closed))
    closed = parentOf(closed)
  return findContaining(stack, element) ?? closed ?? null
}

/** What makes a modal inert unless that is rendered inside: the dialog it opened over, or a part of the page that is in `full` screen. */
export function findCovering(stack: ModalStack, entry: StackEntry, full: Element | null): HTMLElement | undefined {
  const root = entry.element()
  const below = stack.opened.slice(0, stack.opened.indexOf(entry)).map(({ element }) => element())
  /** One declared in the modal opened over it can come below it as well. */
  const dialog = getPage().dialogs.findLast(dialog => below.includes(dialog) && !contains(root, dialog))
  const isAbove = full && full instanceof HTMLElement && !contains(full, document.body) && !contains(root, full) && (!dialog || contains(dialog, full))
  /** Nothing that is put into these is shown. */
  return isAbove && !full.matches('video, canvas, img, iframe, object, embed') ? full : dialog
}

/** After one entered the top layer. */
export function reenterAbove(stack: ModalStack, entry: StackEntry) {
  stack.opened.slice(stack.opened.indexOf(entry) + 1).forEach(other => other.reenter?.())
}

/** Among the modals whose overlay is `auto`, only the topmost one shows it. */
export function showTopOverlay(stack: ModalStack) {
  const entries = stack.active.filter(entry => entry.overlay() === 'auto' && isOnPage(entry))
  entries.forEach((entry, index) => entry.setOverlayVisible(index === entries.length - 1))
}
