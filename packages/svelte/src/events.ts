import { mount, unmount } from 'svelte'

/** What is mounted in a place stays until that is gone: before Svelte 5.51, to unmount it would take the events of an app in the same place as well. */
const heard = new Map<Node, Promise<Record<string, any>>>()

/**
 * Svelte listens at the document for events in what has left the app. By then, the router of SvelteKit has followed a link that its `onclick` would have
 * stopped, and those in a closed shadow root or an iframe do not get there at all. But Svelte also listens where something is mounted.
 */
export function hearEventsIn(place: Element | DocumentFragment) {
  const { mode } = place.getRootNode() as ShadowRoot
  const root = mode === 'closed' || place.ownerDocument !== document ? place : document.body
  for (const [other, listener] of heard) {
    /** Such as the body of the page before, which the router of Astro replaces, or an iframe that was removed. */
    if (!other.isConnected || !other.ownerDocument!.defaultView) {
      heard.delete(other)
      void listener.then(unmount)
    }
  }
  /** Not at once: mounted in an effect of the modal, it would keep that. */
  if (!heard.has(root))
    heard.set(root, Promise.resolve().then(() => mount(() => ({}), { target: root as Element })))
}
