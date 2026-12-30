/** Scrolls to a field with its label. By itself, a browser cares for the input only, and leaves the label under the edge. */
export function showField({ target }: { target: EventTarget | null }) {
  /** At once: the browser would stop a smooth way there for one of its own, which ends at the input. */
  (target as Element | null)?.closest('.field')?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
}
