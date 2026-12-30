import { mount } from 'svelte'

/** What is mounted there stays: before Svelte 5.51, to unmount it would take the events of an app in the same place as well. */
const heard = new WeakSet<Node>()

/**
 * Svelte listens at the document for events in what has left the app. By then, the router of SvelteKit has followed a link that its `onclick` would have
 * stopped, and those in a closed shadow root or an iframe do not get there at all. But Svelte also listens where something is mounted.
 */
export function hearEventsIn(place: Element | DocumentFragment) {
  const { mode } = place.getRootNode() as ShadowRoot
  const root = mode === 'closed' || place.ownerDocument !== document ? place : document.body
  if (heard.has(root))
    return
  heard.add(root)
  mount(() => ({}), { target: root as Element })
}
