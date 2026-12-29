import { getPage } from './page'

/** The element an event really happened on: outside a shadow root, `event.target` is the element that holds it. */
export function targetOf(event: Event): EventTarget | null {
  return event.composedPath()[0] ?? event.target
}

export function getActiveElement(): Element | null {
  let element = document.activeElement
  while (element?.shadowRoot?.activeElement)
    element = element.shadowRoot.activeElement
  return element
}

/** Like `closest()`, also out of the shadow roots around the element. */
export function closest(element: Element, selector: string): Element | null {
  let from: Element | undefined = element
  while (from) {
    const found = from.closest(selector)
    if (found)
      return found
    from = hostOf(from)
  }
  return null
}

/** Like `contains()`, also for an element in a shadow root inside `parent`. */
export function contains(parent: Element | undefined, element: Element | null): boolean {
  if (!parent)
    return false
  let child = element ?? undefined
  while (child) {
    if (parent.contains(child))
      return true
    child = hostOf(child)
  }
  return false
}

/** Moves a node, also from elsewhere in the page without resetting it: a plain move takes the focus and the top layer away, and loads iframes again. */
export function moveInto(parent: ParentNode, node: Element) {
  if (node.parentNode === parent)
    return
  if ('moveBefore' in parent && node.isConnected && parent.isConnected && node.ownerDocument === parent.ownerDocument) {
    (parent as ParentNode & { moveBefore: (node: Node, child: Node | null) => void }).moveBefore(node, null)
    return
  }
  const focused = getActiveElement()
  parent.append(node)
  getPage().stack.opened.filter(({ element }) => contains(node, element() ?? null)).forEach(entry => entry.moved?.())
  if (focused instanceof HTMLElement && contains(node, focused))
    focused.focus({ preventScroll: true })
}

/** Where an element is laid out: also in the slot it was given to, and out of a shadow root. */
export function parentOf(element: Element): HTMLElement | undefined {
  return (element.assignedSlot ?? element.parentElement ?? hostOf(element)) as HTMLElement | undefined
}

function hostOf(element: Element): Element | undefined {
  const root = element.getRootNode()
  return root instanceof ShadowRoot ? root.host : undefined
}
