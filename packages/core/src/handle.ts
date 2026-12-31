import type { LifecycleState } from './lifecycle'
import type { ModalCloseResult, ModalOpenResult, ModalStatus } from './types'
import type { Pending } from './utils'
import { createStore } from './store'
import { createPending } from './utils'

export interface ModalHandleConfig {
  /** Keep the modal rendered once it has closed. */
  keepAlive?: () => boolean | undefined
  /** Created while a server renders: no transition runs there, so the modal counts as opened right away. */
  server?: boolean
  /** Renders the modal in its container. False when a server skips it, a promise when the container is not known yet. */
  attach: () => boolean | Promise<boolean>
  detach: () => void
}

/** A modal opened from code rather than by a prop. */
export interface ModalHandle {
  get: () => Readonly<LifecycleState>
  subscribe: (listener: () => void) => () => void
  /** For the modal it opens: calls back when that has to open or close. Not when it is destroyed, which takes the modal away without asking it. */
  follow: (sync: () => void) => () => void
  /** What followed it last: only that modal reports. */
  follower: () => (() => void) | undefined
  /** Opens it from the start: unlike `open()`, it is rendered open by a server without asking `beforeOpen` first. */
  start: () => void
  /** Called while the modal is opening, it settles with that opening. */
  open: () => Promise<ModalOpenResult>
  /** Called while the modal is closing, it settles with that closing. Called while it is opening, it closes it once it has opened. */
  close: () => Promise<ModalCloseResult>
  /** Whether it is open, and no `close()` waits until it has opened. */
  stays: () => boolean
  destroy: () => void
  /** What the modal component reports back. */
  report: {
    openChange: (open: boolean) => void
    opened: () => void
    closed: () => void
    stopped: (opening: boolean) => void
    statusChange: (status: ModalStatus) => void
  }
}

export function createModalHandle({ keepAlive, server = false, attach, detach }: ModalHandleConfig): ModalHandle {
  const store = createStore<LifecycleState>({ open: false, status: 'closed' })
  /** Shared by every open() asked for while the modal opens, and every close() while it closes. */
  let opening: Pending<ModalOpenResult> | undefined
  let closing: Pending<ModalCloseResult> | undefined
  /** A close() requested while the modal was still opening: applied once it has opened, so the modal mounts open and both lifecycles complete. */
  let closeOnceOpened = false
  let follower: (() => void) | undefined

  function settleOpen(result: ModalOpenResult) {
    const settled = opening
    opening = undefined
    settled?.resolve(result)
  }

  function settleClose(result: ModalCloseResult) {
    const settled = closing
    closing = undefined
    settled?.resolve(result)
  }

  function joinOpen() {
    opening ??= createPending()
    return opening.promise
  }

  function joinClose() {
    closing ??= createPending()
    return closing.promise
  }

  function drop() {
    if (!keepAlive?.())
      leave()
  }

  function leave() {
    /** Still there until its framework renders, it is not to hear of the next open(). */
    follower = undefined
    detach()
  }

  /** What renders it may still mount, so this can only tell. */
  function warnUnlessRendered() {
    setTimeout(() => {
      const { open, status } = store.get()
      if (open && status === 'closed')
        console.warn('[Final Modal] A modal opened from code does not show up. Its component renders no modal, or one that sets `open` itself, or the page has no ModalsContainer of this copy of the package, where the package has one.')
    }, 1000)
  }

  const report: ModalHandle['report'] = {
    openChange: open => store.set({ open }),
    opened() {
      settleOpen('opened')
      if (closeOnceOpened) {
        closeOnceOpened = false
        store.set({ open: false })
      }
      else {
        /** Opened again while it was closing: that close() never sees the modal closed. */
        settleClose('toggled-again')
      }
    },
    closed() {
      /** Opened again by a listener of that event. */
      if (store.get().open) {
        settleClose('closed')
        return
      }
      /** Closed before it finished opening, by Esc, a click outside or anything else than close(). */
      settleOpen('toggled-again')
      settleClose('closed')
      store.set({ status: 'closed' })
      closeOnceOpened = false
      drop()
    },
    stopped(opening) {
      const { status } = store.get()
      if (!opening) {
        settleClose('stopped')
        /** Asked for by the listener that stopped it. */
        if (status === 'opened')
          settleOpen('already-opened')
        return
      }
      settleOpen('stopped')
      /** A close() requested while it was opening finds the modal closed already, or hears it from the one that leaves. */
      if (closeOnceOpened && status === 'closed')
        settleClose('closed')
      closeOnceOpened = false
      /** Asked to open again while it leaves, it goes on leaving. */
      if (status === 'closed')
        drop()
    },
    statusChange(status) {
      /** The component never gets past opening during a server render. */
      if (!server)
        store.set({ status })
    },
  }

  return {
    get: store.get,
    subscribe: store.subscribe,
    follow(sync) {
      const before = follower
      follower = sync
      /** Rendered anew while it was closing, by another container for example: the one that would have told is gone. */
      if (before && before !== sync && !store.get().open)
        report.closed()
      return store.subscribe(() => {
        const { open, status } = store.get()
        if (follower === sync && (open || status !== 'closed'))
          sync()
      })
    },
    follower: () => follower,

    start() {
      store.set({ open: true })
      const attached = attach()
      if (attached instanceof Promise)
        attached.then(shown => shown || store.set({ open: false }))
      else if (!attached)
        store.set({ open: false })
      if (!server)
        warnUnlessRendered()
      else if (store.get().open)
        store.set({ status: 'opened' })
    },

    async open() {
      if (store.get().open) {
        if (closeOnceOpened) {
          closeOnceOpened = false
          settleClose('toggled-again')
        }
        /** Still opening, or not even asked beforeOpen yet: the component reports opening once beforeOpen let it. */
        return store.get().status === 'opened' ? 'already-opened' : joinOpen()
      }

      const attached = attach()
      if (!(attached instanceof Promise ? await attached : attached))
        return 'skipped-on-server'
      /** Asked for twice before it knew where. */
      if (store.get().open)
        return joinOpen()

      /** Nothing would ever report the modal as opened during a server render. */
      if (server) {
        store.set({ open: true, status: 'opened' })
        return 'opened'
      }

      warnUnlessRendered()
      settleOpen('toggled-again')
      /** Esc was faster than a close() that waited. */
      closeOnceOpened = false
      /** The modal may stop it, and report that, as soon as it hears of it. */
      const opened = joinOpen()
      store.set({ open: true })
      return opened
    },

    close() {
      if (!store.get().open)
        return store.get().status === 'closed' ? Promise.resolve('already-closed') : joinClose()

      if (server) {
        store.set({ open: false, status: 'closed' })
        detach()
        return Promise.resolve('closed')
      }

      if (closeOnceOpened)
        return joinClose()

      /** Started open and not rendered yet: no modal will report that it closed. */
      if (!opening && store.get().status === 'closed') {
        store.set({ open: false })
        drop()
        return Promise.resolve('closed')
      }

      settleClose('toggled-again')
      const closed = joinClose()
      if (opening)
        closeOnceOpened = true
      else
        store.set({ open: false })
      return closed
    },

    stays: () => store.get().open && !closeOnceOpened,

    destroy() {
      settleOpen('destroyed')
      settleClose('destroyed')
      closeOnceOpened = false
      store.set({ open: false, status: 'closed' })
      leave()
    },

    report,
  }
}
