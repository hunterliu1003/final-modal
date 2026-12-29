export function h<Tag extends keyof HTMLElementTagNameMap>(tag: Tag, attributes: Record<string, string> = {}, ...children: Node[]) {
  const element = document.createElement(tag)
  for (const [name, value] of Object.entries(attributes))
    element.setAttribute(name, value)
  element.append(...children)
  return element
}

const classes = new WeakMap<Element, string>()

/** The classes that come and go, beside the ones that the page has on its element. In one write, for whoever observes them. */
export function setClasses(element: Element, next: string) {
  const before = classes.get(element) ?? ''
  if (before === next)
    return
  classes.set(element, next)
  const own = before.split(' ')
  /** `className` of an `<svg>` is not a string. */
  element.setAttribute('class', [...element.classList].filter(name => !own.includes(name)).concat(next || []).join(' '))
}

const written = new WeakMap<Element, Map<string, string>>()

/** Writes an attribute where the page has none, and takes it back with `undefined`. */
export function setDefault(element: Element, name: string, value: string | undefined) {
  const own = written.get(element) ?? new Map<string, string>()
  written.set(element, own)
  const before = element.getAttribute(name) ?? undefined
  if (before !== undefined && before !== own.get(name)) {
    own.delete(name)
  }
  else if (value === undefined) {
    own.delete(name)
    element.removeAttribute(name)
  }
  else if (value !== before) {
    own.set(name, value)
    element.setAttribute(name, value)
  }
}
