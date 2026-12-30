import type { ModalStack, StackEntry } from './page'
import { closest, contains } from './dom'

/** Nothing gets above the top layer but what enters it later, so a modal that opens over one in there has to follow. */
export function isAboveTopLayer(stack: ModalStack, entry: StackEntry): boolean {
  const root = entry.element()
  if (!root)
    return false
  const below = stack.opened[stack.opened.indexOf(entry) - 1]?.element()
  /** Such as a panel that stays open, with the button in it. */
  const popover = entry.opener && closest(entry.opener.element, ':popover-open')
  return [below?.matches(':popover-open, :modal') && below, popover].some(layer => !!layer && !contains(layer, root))
}

/** Whether an ancestor, such as one with a transform or a filter, keeps a fixed element from covering the page. */
export function isClipped(element: HTMLElement): boolean {
  return element.offsetParent !== null && getComputedStyle(element).position === 'fixed'
}

/** Tells whether it was not in there yet. */
export function enterTopLayer(element: HTMLElement): boolean {
  if (element.matches(':popover-open'))
    return false
  element.popover = 'manual'
  element.showPopover()
  return true
}

export function leaveTopLayer(element: HTMLElement) {
  if (element.matches(':popover-open'))
    element.hidePopover()
  element.removeAttribute('popover')
}

/** What is moved on the page falls out of the top layer, such as the item of a list that is sorted with all that is in it. */
export function watchMoves(element: Element, callback: () => void): MutationObserver {
  const moves = new MutationObserver(callback)
  moves.observe(element.getRootNode(), { childList: true, subtree: true })
  return moves
}
