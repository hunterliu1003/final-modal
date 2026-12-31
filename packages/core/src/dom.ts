/** Not when a timer comes after the end of a unit test, which takes the page away but not the timers. */
export function hasPage() {
  return typeof document !== 'undefined'
}

/** The element an event really happened on: outside a shadow root, `event.target` is the element that holds it. */
export function targetOf(event: Event): EventTarget | null {
  return event.composedPath()[0] ?? event.target
}

/**
 * Returns what takes the listener off again. The option `signal` throws in Vitest with zone.js: the signal is Node's there, and
 * zone.js listens to it with the method of jsdom.
 */
export function on<Type extends keyof HTMLElementEventMap>(
  target: EventTarget,
  type: Type,
  listener: (e: HTMLElementEventMap[Type]) => void,
  options?: AddEventListenerOptions,
): () => void {
  target.addEventListener(type, listener as EventListener, options)
  return () => {
    try {
      target.removeEventListener(type, listener as EventListener, options)
    }
    catch {
      /** The window of a frame that has gone to another site. */
    }
  }
}

/** A closed shadow root and an iframe hide from the page what has the focus in there. */
export function treeOf(element: Element): Document | ShadowRoot {
  const tree = element.getRootNode()
  if (!(tree instanceof ShadowRoot))
    return element.ownerDocument
  return tree.mode === 'closed' ? tree : treeOf(tree.host)
}

/** What has the focus, as an element that may be in a closed shadow root sees it. */
export function getActiveElement(from?: Element): Element | null {
  const tree = from && treeOf(from)
  let element = (tree instanceof ShadowRoot ? tree.activeElement : null) ?? document.activeElement
  while (element?.shadowRoot?.activeElement)
    element = element.shadowRoot.activeElement
  return element
}

/** Like `closest()`, also out of the shadow roots around the element and of the slots it was given to. */
export function closest(element: Element, selector: string): Element | null {
  let from: Element | undefined = element
  while (from && !from.matches(selector))
    from = parentOf(from)
  return from ?? null
}

/** Old browsers and jsdom only tell whether it is on the page. */
export function isShown(element: Element): boolean {
  return element.isConnected && element.checkVisibility?.({ visibilityProperty: true }) !== false
}

/** Like `contains()`, also for an element in a shadow root inside `parent`, or in a slot there. */
export function contains(parent: Element | undefined, element: Element | null): boolean {
  let child = element ?? undefined
  while (child && child !== parent)
    child = parentOf(child)
  return !!child
}

/** Like `querySelectorAll()`, also in the shadow roots of the custom elements inside. */
export function findAll(parent: ParentNode | undefined, selector: string): HTMLElement[] {
  if (!parent)
    return []
  const inShadowRoots = Array.from(parent.querySelectorAll('*'), ({ shadowRoot }) => shadowRoot ? findAll(shadowRoot, selector) : [])
  return [...parent.querySelectorAll<HTMLElement>(selector), ...inShadowRoots.flat()]
}

/** Where `appendTo` wants a modal: in an element, or in what its selector finds. */
export function findPlace<Place extends Element | DocumentFragment>(appendTo: string | Place | null | undefined): Place | Element {
  if (typeof appendTo !== 'string')
    return appendTo ?? document.body
  const place = document.querySelector(appendTo)
  if (!place)
    console.warn(`[Final Modal] Nothing matches appendTo="${appendTo}": the modal is in the body instead.`)
  return place ?? document.body
}

/** Moves a node, also from elsewhere in the page without resetting it: a plain move takes the focus away and loads iframes again. */
export function moveInto(parent: ParentNode, node: Element, before: Node | null = null) {
  if (node.parentNode === parent)
    return
  if ('moveBefore' in parent && node.isConnected && parent.isConnected && node.ownerDocument === parent.ownerDocument) {
    (parent as ParentNode & { moveBefore: (node: Node, child: Node | null) => void }).moveBefore(node, before)
    return
  }
  const restore = keepState(node)
  parent.insertBefore(node, before)
  restore()
}

/** Gives back what a plain move takes away, once called after it: the focus, and where everything inside is scrolled to. */
export function keepState(root: Element) {
  const focused = getActiveElement(root)
  const scrolled = [root, ...root.querySelectorAll('*')]
    .map(element => ({ element, top: element.scrollTop, left: element.scrollLeft }))
    .filter(({ top, left }) => top || left)
  return () => {
    scrolled.forEach(({ element, top, left }) => element.scrollTo({ top, left, behavior: 'instant' }))
    if (focused instanceof HTMLElement && focused !== getActiveElement(root) && contains(root, focused))
      refocus(focused)
  }
}

/** For WebKit, the page stays inert below a dialog that has just closed, until something asks for the layout. */
export function refocus(element: HTMLElement | undefined) {
  element?.getBoundingClientRect()
  element?.focus({ preventScroll: true })
}

/** Where an element is laid out: also in the slot it was given to, and out of a shadow root. */
export function parentOf(element: Element): HTMLElement | undefined {
  return (element.assignedSlot ?? element.parentElement ?? hostOf(element)) as HTMLElement | undefined
}

function hostOf(element: Element): Element | undefined {
  const root = element.getRootNode()
  return root instanceof ShadowRoot ? root.host : undefined
}
