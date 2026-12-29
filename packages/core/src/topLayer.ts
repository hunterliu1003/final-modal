import type { ModalStack, StackEntry } from './page'
import { contains } from './dom'

/** Nothing gets above the top layer but what enters it later, so a modal that opens over one in there has to follow. */
export function isAboveTopLayer(stack: ModalStack, entry: StackEntry): boolean {
  const root = entry.element()
  const below = stack.opened[stack.opened.indexOf(entry) - 1]?.element()
  return !!root && !!below && below.matches(':popover-open, :modal') && !contains(below, root)
}

/** Whether an ancestor, such as one with a transform or a filter, keeps a fixed element from covering the page. */
export function isClipped(element: HTMLElement): boolean {
  return element.offsetParent !== null && getComputedStyle(element).position === 'fixed'
}

export function enterTopLayer(element: HTMLElement) {
  element.popover = 'manual'
  if (!element.matches(':popover-open'))
    element.showPopover()
}

export function leaveTopLayer(element: HTMLElement) {
  if (element.matches(':popover-open'))
    element.hidePopover()
  element.removeAttribute('popover')
}
