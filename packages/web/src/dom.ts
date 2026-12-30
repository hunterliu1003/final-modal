export function h<Tag extends keyof HTMLElementTagNameMap>(tag: Tag, attributes: Record<string, string> = {}, ...children: Node[]) {
  const element = document.createElement(tag)
  for (const [name, value] of Object.entries(attributes))
    element.setAttribute(name, value)
  element.append(...children)
  return element
}

/** Tells the classes that the page has not written, also in the copy of the page that Turbo or htmx keeps for Back. */
const ADDED = 'data-vfm-classes'
const lastAdded = new WeakMap<Element, string[]>()
const wordsOf = (text: string | null) => text?.split(' ').filter(Boolean) ?? []

/** The classes that come and go, beside the ones that the page has on its element. In one write, for whoever observes them. */
export function setClasses(element: Element, next: string) {
  const last = lastAdded.get(element) ?? wordsOf(element.getAttribute(ADDED))
  const before = [...element.classList]
  const own = before.filter(name => !last.includes(name))
  const added = wordsOf(next).filter(name => !own.includes(name))
  /** Not forgotten once they are gone: htmx writes the classes of its copy again when that is in the page already. */
  lastAdded.set(element, added.length ? added : last)
  const after = [...own, ...added]
  /** `className` of an `<svg>` is not a string. */
  if (`${after}` !== `${before}`)
    element.setAttribute('class', after.join(' '))
  if (added.length)
    element.setAttribute(ADDED, added.join(' '))
  else
    element.removeAttribute(ADDED)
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
