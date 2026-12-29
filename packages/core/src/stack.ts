import type { ModalStack, StackEntry } from './page'
import { contains } from './dom'
import { getPage } from './page'
import { moveToLast, removeFrom } from './utils'

function isOnPage(entry: StackEntry) {
  const element = entry.element()
  return !element || element.isConnected
}

/** `opening` counts even when it still holds an element of the last time, for a framework that does not take it back. */
function reindex(stack: ModalStack, opening?: StackEntry) {
  stack.opened.filter(entry => entry === opening || isOnPage(entry)).forEach((entry, index) => entry.setIndex(index))
}

function changed(stack: ModalStack) {
  stack.opened.forEach(entry => entry.stackChanged?.())
}

/** Whether a modal on top of this one takes the keyboard from it: as soon as that opens, while its own trap only starts a frame later. */
export function isUnder(stack: ModalStack, entry: StackEntry) {
  const index = stack.active.indexOf(entry)
  return index !== -1 && stack.active.slice(index + 1).some(above =>
    (above.trapsFocus() || above.covers()) && !contains(above.element(), entry.element() ?? null))
}

/** Puts a modal that opens on top of the others. */
export function pushToStack(stack: ModalStack, entry: StackEntry) {
  moveToLast(stack.opened, entry)
  moveToLast(stack.active, entry)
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
  if (!root || path.includes(root))
    return !!root
  const tree = root.getRootNode()
  return tree instanceof ShadowRoot && path.includes(tree.host) && contains(root, tree.activeElement)
}

/** The modal a key belongs to: the topmost one it was pressed in, unless one above it holds the focus. */
export function findPressed(stack: ModalStack, event: Event): StackEntry | undefined {
  const path = event.composedPath()
  const entries = stack.active.filter(isOnPage).reverse()
  /** The control that had the focus got disabled: until the next Tab nothing has it, and the trap does not notice. */
  if (event.target === document.body && entries[0]?.trapsFocus())
    return entries[0]
  return entries.find((entry, index) =>
    isPressedIn(entry.element(), path) && !entries.slice(0, index).some(above => above.trapsFocus() || above.covers()))
}

/** The root of the modal an element is in. */
export function findContaining(stack: ModalStack, element: Element): Element | null {
  return stack.opened.map(entry => entry.element()).findLast(root => contains(root, element)) ?? null
}

/** The dialog that makes a modal above it inert, unless that is rendered inside. One declared in the modal opened over it can come below it as well. */
export function findDialogBelow(stack: ModalStack, entry: StackEntry): HTMLDialogElement | undefined {
  const below = stack.opened.slice(0, stack.opened.indexOf(entry)).map(({ element }) => element())
  return getPage().dialogs.findLast(dialog => below.includes(dialog) && !contains(entry.element(), dialog))
}

/** Among the modals whose overlay is `auto`, only the topmost one shows it. */
export function showTopOverlay(stack: ModalStack) {
  const entries = stack.active.filter(isOnPage)
  const top = entries.findLast(entry => entry.overlay() === 'auto')
  entries.forEach(entry => entry.setOverlayVisible(entry === top || entry.overlay() !== 'auto'))
}
