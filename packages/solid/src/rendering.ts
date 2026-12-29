import type { Accessor } from 'solid-js'
import { isServer } from '@solidjs/web'
import { createSignal, getOwner, onCleanup, onFlush, runWithOwner } from 'solid-js'

interface Source<T> {
  /** Solid tells in development which signals waited for something. */
  name: string
  get: () => T
  subscribe: (listener: () => void) => () => void
}

/**
 * Runs it in an update of its own. The one that is running may wait for something that loads, such as the next page, and an
 * error in an effect, also one of a listener of the user, would end every update of the page.
 */
export function inOwnUpdate(run: () => void) {
  runWithOwner(null, () => onFlush(run))
}

/** Something of core as a signal, which has the `initial` value until core tells of a change. */
export function createSource<T>({ name, get, subscribe }: Source<T>, initial = get): Accessor<T> {
  const [value, setValue] = createSignal(() => initial(), { name: `final-modal.${name}` })
  /** A server cleans nothing up after a page that throws. */
  if (isServer)
    return value
  const stop = subscribe(() => inOwnUpdate(() => setValue(get)))
  if (getOwner())
    onCleanup(stop)
  return value
}
