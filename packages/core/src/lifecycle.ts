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
  /** `beforeOpen` or `beforeClose` stopped the open or the close. */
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
   * Set when an owner that holds the open state decides alone, as React and Solid expect of a controlled component: the
   * modal then only asks for a change, which happens once the owner renders it. Calls back after the next render.
   */
  ask?: (answered: () => void) => void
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
  /** Settles what was asked for while nothing can finish it. */
  abandon: () => void
}

export function createLifecycle({ owner, defaultOpen = false, ask, events, transitions }: LifecycleConfig): Lifecycle {
  const store = createStore<LifecycleState>({ open: false, status: 'closed' })
  /** Bumped by every open and close, so one toggled again before it finished does not report. */
  let run = 0
  let pending: (Pending<ModalOpenResult | ModalCloseResult> & { show: boolean }) | undefined
  let lastOwned = owner()
  /** What the owner was told since: until it renders again, its state is an older one. */
  let told: boolean | undefined
  /** Set while `beforeOpen` or `beforeClose` runs: the same change asked for from inside it is this one. */
  let asking: boolean | undefined
  /** What `beforeOpen` or `beforeClose` let through and the owner has not answered. They are not asked again when it does, however late. */
  let asked: boolean | undefined
  /** Until the owner had its chance to answer, the same change asked for again is this one. */
  let waiting = false
  /** Whether it opens once mounted, unless an open or close was asked for before that. */
  let resume = defaultOpen
  let untouched = true
  /** An open or close asked for while the component unmounts would run its transition on a component that is gone. */
  let unmounted = false

  function stopped(next: boolean) {
    untouched = false
    let stop = false
    const event = {
      stop() {
        stop = true
      },
    }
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
    tell(!next, true)
    events.stopped(next)
    settle('stopped')
    return true
  }

  function setOpen(next: boolean) {
    if (next === store.get().open || next === asking || (waiting && next === asked) || stopped(next))
      return
    const owned = owner()
    if (!ask || owned === undefined || owned === next) {
      change(next)
      return
    }
    asked = next
    waiting = true
    tell(next)
    const answered = () => {
      waiting = false
      sync()
    }
    sync()
    if (asked === next)
      ask(answered)
    else
      answered()
  }

  function tell(open: boolean, bounced = false) {
    told = open
    events.openChange(open, bounced)
  }

  function sync() {
    const owned = owner()
    if (owned === lastOwned)
      return
    lastOwned = owned
    told = undefined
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
    if (next !== (told ?? owner()) && !starting)
      tell(next)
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
      if (pending?.show === opening)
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

  /** Asking for the opposite ends what was asked for before. */
  function overtake(show: boolean) {
    if (asked === !show) {
      asked = undefined
      tell(show)
    }
    if (pending?.show === !show)
      settle('toggled-again')
  }

  function toggle(show = !store.get().open) {
    const { status } = store.get()
    overtake(show)
    if (status === (show ? 'opened' : 'closed') && show === store.get().open)
      return Promise.resolve(show ? 'already-opened' : 'already-closed')
    /** Shared by every toggle that asks for the same change. */
    pending ??= { show, ...createPending<ModalOpenResult | ModalCloseResult>() }
    const { promise } = pending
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
      waiting = false
      resume = store.get().open
      untouched = true
      store.set({ open: false })
      setStatus('closed')
      settle('destroyed')
    },
    abandon: () => settle('destroyed'),
  }
}

export interface ModalLifecycleHooks {
  /** Shows the modal. A returned promise holds `opened` back until it settles, for example until an enter transition ends. */
  open: () => unknown
  /** Hides the modal. A returned promise holds `closed` back until it settles. */
  close: () => unknown
}

/** The transitions of a modal that shows itself: its hooks run once it has mounted and rendered the new state. */
export function createHookTransitions(hooks: ModalLifecycleHooks, afterRender: AfterRender) {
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
      try {
        await hook()
      }
      finally {
        done()
      }
    }
  }

  return {
    open: after(hooks.open),
    close: after(hooks.close),
    mount: () => resolveMounted(),
    unmount: () => latest++,
  }
}
