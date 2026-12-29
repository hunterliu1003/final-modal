import { mount } from 'svelte'

/** What is mounted there stays: before Svelte 5.51, to unmount it would take the events of an app in the same place as well. */
const heard = new WeakSet<Node>()

/** Svelte listens at the document for events in what has left the app. Those in a closed shadow root or an iframe do not get there, but Svelte also listens where something is mounted. */
export function hearEventsIn(place: Element | DocumentFragment) {
  const { mode } = place.getRootNode() as ShadowRoot
  if ((mode !== 'closed' && place.ownerDocument === document) || heard.has(place))
    return
  heard.add(place)
  mount(() => ({}), { target: place as Element })
}
