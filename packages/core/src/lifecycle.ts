import type { ModalCloseResult, ModalOpenResult, ModalStatus, ModalToggle, StoppableEvent } from './types'
import type { AfterRender, Pending } from './utils'
import { createStore } from './store'
import { createPending, noop } from './utils'

export interface LifecycleEvents {
  /** The modal opened or closed, or asks its owner to. `bounced` when a change was stopped, for an owner that already made it. */
  openChange: (open: boolean, bounced: boolean) => void
  beforeOpen: (event: StoppableEvent) => void
  opened: () => void
  beforeClose: (event: StoppableEvent) => void
  closed: () => void
  /** The open or the close did not happen: `beforeOpen` or `beforeClose` stopped it, or its owner did not go along. */
  stopped: (opening: boolean) => void
  statusChange: (status: ModalStatus) => void
}

export interface LifecycleState {
  open: boolean
  status: ModalStatus
}

export interface LifecycleConfig {
  /** The open state its owner holds, or undefined when nobody does. */
  owner: () => boolean | undefined
  /** Open once mounted, when nobody holds the open state. */
  defaultOpen?: boolean
  /**
   * Set when an owner that holds the open state decides alone, as React and Solid expect of a controlled component:
   * the modal then only asks, and calls back once the owner had its chance to render an answer.
   */
  ask?: (settled: () => void) => void
  events: LifecycleEvents
  transitions: {
    open: (done: () => void) => void
    close: (done: () => void) => void
  }
}

export interface Lifecycle {
  get: () => Readonly<LifecycleState>
  subscribe: (listener: () => void) => () => void
  /** Opens or closes the modal from inside, after `beforeOpen` or `beforeClose` let it. */
  setOpen: (open: boolean) => void
  /** Follows the open state of the owner, if it changed since the last call. */
  sync: () => void
  /** Reports a modal that already closed by itself, so `beforeClose` is not asked. */
  reportClosed: () => void
  /** Resolves once the modal has opened or closed. Called while the modal is heading there, it settles with that change. */
  toggle: ModalToggle
  /** Opens a modal that starts open, unless `setOpen()` did already. */
  mount: () => void
  /** Can be mounted again, as open as it was. */
  unmount: () => void
}

export function createLifecycle({ owner, defaultOpen = false, ask, events, transitions }: LifecycleConfig): Lifecycle {
  const store = createStore<LifecycleState>({ open: false, status: 'closed' })
  /** Bumped by every open and close, so one toggled again before it finished does not report. */
  let run = 0
  let pending: (Pending<ModalOpenResult | ModalCloseResult> & { show: boolean }) | undefined
  let lastOwned = owner()
  /** Set while `beforeOpen` or `beforeClose` runs: the same change asked for from inside it is this one. */
  let asking: boolean | undefined
  /** What `beforeOpen` or `beforeClose` already let through and only the owner has not answered. */
  let asked: boolean | undefined
  /** Whether it opens once mounted, unless an open or close was asked for before that. */
  let resume = defaultOpen
  let untouched = true
  /** An open or close asked for while the component unmounts would run its transition on a component that is gone. */
  let unmounted = false

  function stopped(next: boolean) {
    untouched = false
    let stop = false
    const event = { stop: () => { stop = true } }
    asking = next
    try {
      if (next)
        events.beforeOpen(event)
      else
        events.beforeClose(event)
    }
    finally {
      asking = undefined
    }
    if (!stop)
      return false
    events.openChange(!next, true)
    events.stopped(next)
    settle('stopped')
    return true
  }

  function setOpen(next: boolean) {
    if (next === store.get().open || next === asking || next === asked || stopped(next))
      return
    const owned = owner()
    if (!ask || owned === undefined || owned === next) {
      change(next)
      return
    }
    asked = next
    events.openChange(next, false)
    ask(() => {
      if (asked !== next)
        return
      asked = undefined
      events.stopped(next)
      settle('stopped')
    })
  }

  function sync() {
    const owned = owner()
    if (owned === lastOwned)
      return
    lastOwned = owned
    const next = !!owned
    if (next === store.get().open)
      return
    if (next !== asked && stopped(next))
      return
    asked = undefined
    change(next)
  }

  function change(next: boolean, starting = false) {
    if (pending && pending.show !== next)
      settle('toggled-again')
    store.set({ open: next })
    setStatus(next ? 'opening' : 'closing')
    if (!unmounted)
      transition(next)
    if (next !== owner() && !starting)
      events.openChange(next, false)
  }

  function transition(opening: boolean) {
    const current = ++run
    function done() {
      if (current !== run)
        return
      setStatus(opening ? 'opened' : 'closed')
      if (opening)
        events.opened()
      else
        events.closed()
      settle(opening ? 'opened' : 'closed')
    }
    if (opening)
      transitions.open(done)
    else
      transitions.close(done)
  }

  function setStatus(status: ModalStatus) {
    if (status === store.get().status)
      return
    store.set({ status })
    events.statusChange(status)
  }

  function settle(result: ModalOpenResult | ModalCloseResult) {
    const settled = pending
    pending = undefined
    settled?.resolve(result)
  }

  /** The promise of the change heading to `show`, shared by every toggle that asks for it. */
  function heading(show: boolean) {
    pending ??= { show, ...createPending<ModalOpenResult | ModalCloseResult>() }
    return pending.promise
  }

  function toggle(show = !store.get().open) {
    const { open, status } = store.get()
    if (open === show) {
      if (status === (show ? 'opening' : 'closing'))
        return heading(show)
      return Promise.resolve(show ? 'already-opened' : 'already-closed')
    }
    if (asking === show)
      return heading(show)
    if (pending?.show !== show)
      settle('toggled-again')
    const promise = heading(show)
    setOpen(show)
    return promise
  }

  return {
    get: store.get,
    subscribe: store.subscribe,
    setOpen,
    sync,
    reportClosed() {
      if (store.get().open)
        change(false)
    },
    toggle: toggle as ModalToggle,
    mount() {
      unmounted = false
      if (untouched && (owner() ?? resume) && !stopped(true))
        change(true, true)
    },
    unmount() {
      unmounted = true
      run++
      asked = undefined
      resume = store.get().open
      untouched = true
      store.set({ open: false })
      setStatus('closed')
      settle('destroyed')
    },
  }
}

export interface LifecycleHooks {
  /** Shows the modal. A returned promise holds `opened` back until it settles, for example until an enter transition ends. */
  open: () => unknown
  /** Hides the modal. A returned promise holds `closed` back until it settles. */
  close: () => unknown
}

/** The transitions of a modal that shows itself: its hooks run once it has mounted and rendered the new state. */
export function createHookTransitions(hooks: LifecycleHooks, afterRender: AfterRender) {
  let resolveMounted: () => void = noop
  const mounted = new Promise<void>(resolve => resolveMounted = resolve)
  /** Only the last open or close asked for before the render runs its hook, and none once unmounted. */
  let latest = 0

  function after(hook: () => unknown) {
    return async (done: () => void) => {
      const id = ++latest
      await mounted
      await new Promise<void>(resolve => afterRender(resolve))
      if (id !== latest)
        return
      await hook()
      done()
    }
  }

  return {
    open: after(hooks.open),
    close: after(hooks.close),
    mount: () => resolveMounted(),
    unmount: () => latest++,
  }
}
