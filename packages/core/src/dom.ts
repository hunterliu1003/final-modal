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
export function contains(parent: Element | undefined, element: Element): boolean {
  let child: Element | undefined = element
  while (parent && child) {
    if (parent.contains(child))
      return true
    child = hostOf(child)
  }
  return false
}

function hostOf(element: Element): Element | undefined {
  const root = element.getRootNode()
  return root instanceof ShadowRoot ? root.host : undefined
}
