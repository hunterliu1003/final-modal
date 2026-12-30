import type { ModalCloseResult, ModalId, Modals, ModalsToggle } from '@final-modal/core'
import { createModals } from '@final-modal/core'

export const isServer = typeof document === 'undefined'

const KEY = Symbol.for('final-modal.web.v1')

/** An element is defined once per page, by one of the copies of this package on it, and all of them have to find its modals. */
export const pageModals: Modals = (globalThis as { [KEY]?: Modals })[KEY] ??= createModals({ server: isServer, shared: true })

export interface ModalsReturn {
  /** Open, close or toggle the modal with that `modalId` or `id`. Gives `undefined` when there is none. */
  open: Modals['open']
  close: Modals['close']
  toggle: ModalsToggle
  closeAll: () => Promise<PromiseSettledResult<ModalCloseResult>[]>
  /** The `modalId` or `id` of each open modal, in the order they opened. */
  readonly opened: readonly (ModalId | undefined)[]
  /** Calls back whenever `opened` changes. Gives back how to stop. */
  subscribe: (listener: () => void) => () => void
}

let opened: ModalsReturn['opened'] = []

/** The modals of the page. */
export const modals: ModalsReturn = {
  open: pageModals.open,
  close: pageModals.close,
  toggle: pageModals.toggle,
  closeAll: pageModals.closeAll,
  subscribe: pageModals.subscribe,
  /** The same array until they change, as `useSyncExternalStore()` of React expects. */
  get opened() {
    const ids = pageModals.get().opened.map(modal => modal.id())
    if (ids.length !== opened.length || ids.some((id, index) => id !== opened[index]))
      opened = ids
    return opened
  },
}
