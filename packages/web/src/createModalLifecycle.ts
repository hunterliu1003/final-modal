import type { ModalCloseResult, ModalLifecycleHooks, ModalOpenResult, ModalStatus, ModalToggle } from '@final-modal/core'
import { createHookTransitions, createLifecycle } from '@final-modal/core'
import { eventsOf } from './ModalElement'
import { pageModals } from './modals'

export interface CreateModalLifecycleReturn {
  /** Whether it is open. Not between `disconnect()` and `connect()`. */
  readonly isOpen: boolean
  /** Where it is right now. */
  readonly status: ModalStatus
  /** Resolves once it has opened, or with why it did not. */
  open: () => Promise<ModalOpenResult>
  /** Resolves once it has closed, or with why it did not. */
  close: () => Promise<ModalCloseResult>
  /** Opens or closes it. Without `open`, it does the opposite of where it is heading. */
  toggle: ModalToggle
  /** Tells that it already closed by itself, so `beforeclose` is not asked. */
  reportClosed: () => void
  /** Its element is in the page: `modals` knows it, and it can open. Not needed for one that is there already. */
  connect: () => void
  /**
   * Its element leaves the page, or is hidden with the part of the page it is in: an open modal closes without any event,
   * and is open again after `connect()`.
   */
  disconnect: () => void
}

/**
 * Gives an element of your own the events and promises of `<final-modal>`, so that `modals` opens and closes it by its `id` too.
 * A promise that a hook returns holds `opened` and `closed` back until it settles.
 *
 * Focus, Esc, the scroll of the page and its place among other modals stay up to you: a native `<dialog>` brings most of that.
 * @example
 * ```ts
 * const dialog = document.querySelector('dialog')!
 * const modal = createModalLifecycle(dialog, {
 *   open: () => dialog.showModal(),
 *   close: () => dialog.close(),
 * })
 *
 * dialog.addEventListener('beforeclose', event => hasChanges() && event.preventDefault())
 * // The event can come late, when the dialog is open again.
 * dialog.addEventListener('close', () => dialog.open || modal.reportClosed())
 * ```
 */
export function createModalLifecycle(element: HTMLElement, hooks: ModalLifecycleHooks): CreateModalLifecycleReturn {
  const transitions = createHookTransitions(hooks, queueMicrotask)
  const lifecycle = createLifecycle({
    owner: () => undefined,
    /** Outside of the page it has none: one with the same id can be in its place already. */
    id: () => element.isConnected ? element.id || undefined : undefined,
    modals: pageModals,
    afterRender: queueMicrotask,
    transitions,
    events: eventsOf(element),
  })

  let connected = false
  function connect() {
    connected = true
    lifecycle.mount()
    transitions.mount()
  }
  if (element.isConnected)
    connect()

  const { get, toggle, reportClosed } = lifecycle
  return {
    get isOpen() {
      return connected && get().open
    },
    get status() {
      return connected ? get().status : 'closed'
    },
    open: () => toggle(true),
    close: () => toggle(false),
    toggle,
    reportClosed,
    connect,
    disconnect() {
      connected = false
      transitions.hide()
      lifecycle.suspend()
    },
  }
}
