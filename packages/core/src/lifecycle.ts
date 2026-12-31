import type { ModalHandle } from './handle'
import type { ModalStack } from './page'
import type { ModalCloseResult, ModalId, ModalOpenResult, ModalStatus, ModalToggle, StoppableEvent } from './types'
import type { AfterRender, Pending } from './utils'
import { createStore } from './store'
import { createPending, ignoreAbort, noop } from './utils'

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

/** A modal of the app, as whoever did not render it sees it. */
export interface ModalInstance {
  id: () => ModalId | undefined
  get: () => Readonly<LifecycleState>
  toggle: ModalToggle
}

/** What the modals of an app hear of each of them. */
export interface ModalRegistry {
  /** Set while a server renders: a modal opens there, but nothing ever reports it as opened. */
  server: boolean
  /** The open modals of the request that a server renders. In a browser all modals of the page share one. */
  stack: ModalStack
  /** Makes a modal known by its id. Gives back how to forget it. */
  add: (modal: ModalInstance) => () => void
  /** Its id or its status changed. */
  changed: (modal: ModalInstance) => void
  /** It opens, on top of the others. */
  opened: (modal: ModalInstance) => void
  /** It has closed, or is hidden together with what it is in. */
  closed: (modal: ModalInstance) => void
}

/** A modal as the ones declared in it see it. */
export interface ModalParent {
  sync: () => void
  whenMounted: (callback: () => void) => void
  stack?: ModalStack
}

export interface LifecycleConfig {
  /** The open state its owner holds, or undefined when nobody does. */
  owner: () => boolean | undefined
  /** Open once mounted, when nobody holds the open state. */
  defaultOpen?: () => boolean | undefined
  /**
   * An owner that holds the open state decides alone, as React and Solid expect of a controlled component: the modal then
   * only asks for a change, which happens once the owner renders it.
   */
  controlled?: boolean
  events: Partial<LifecycleEvents>
  /**
   * Calls back once the last state change is in the DOM, and the element of the modal in the page. Never at once, and in the
   * order it was asked to. A transition has to have started by then: with none running, the modal counts as opened or closed.
   */
  afterRender: AfterRender
  /** The modals of the app, to list it and to open and close it by its id. */
  modals?: Partial<ModalRegistry>
  id?: () => ModalId | undefined
  /** What opens it from code, while nobody else holds its open state. */
  handle?: () => ModalHandle | undefined
  /** What the handle opens it with, for `beforeOpen` too, only reaches a mounted modal by a render. */
  awaitsProps?: boolean
  /** The modal it is declared in, for a framework that mounts what is inside a component before the component itself. */
  parent?: ModalParent
  transitions: {
    open: (done: () => void) => void
    close: (done: () => void) => void
    /** Gives up what it shares with the page, because it is hidden or `gone`. */
    release?: (gone: boolean) => void
    /** No longer hidden: when it is open, it takes that again. */
    resume?: () => void
  }
}

export interface Lifecycle {
  get: () => Readonly<LifecycleState>
  subscribe: (listener: () => void) => () => void
  /** Opens or closes the modal from inside, after `beforeOpen` or `beforeClose` let it. */
  setOpen: (open: boolean) => void
  /** Follows what changed since the last call: the open state of the owner and the id. */
  sync: () => void
  /** Reports a modal that already closed by itself, so `beforeClose` is not asked. */
  reportClosed: () => void
  /** Resolves once the modal has opened or closed. Called while the modal is heading there, it settles with that change. */
  toggle: ModalToggle
  /** Known by its id from now on, for a framework that tells the component around it earlier than this one that they are in the page. */
  join: () => void
  /** Opens it if it starts open, was opened before, or was asked to open meanwhile. After `suspend()` it goes on where it was, without any event. */
  mount: () => void
  /** Calls back once it is mounted, right away when it is. */
  whenMounted: (callback: () => void) => void
  /**
   * Hidden together with the part of the page it is in: it gives up what it shares with the page, unless it is mounted again
   * within the same task. Until it is, it closes when asked to, but does not open.
   */
  suspend: () => void
  unmount: () => void
}

/** Modals whose part of the page is back. */
const returning: { opening: number, resume: () => void }[] = []
let openings = 0

/** The one opened last goes on top again: frameworks bring back what is in a part of the page in the order it is declared, or the other way round. */
function inOpeningOrder(opening: number, resume: () => void) {
  returning.push({ opening, resume })
  if (returning.length === 1)
    queueMicrotask(() => returning.splice(0).sort((a, b) => a.opening - b.opening).forEach(({ resume }) => resume()))
}

export function createLifecycle(config: LifecycleConfig): Lifecycle {
  const { defaultOpen, controlled = false, afterRender, modals, parent, transitions } = config
  const store = createStore<LifecycleState>({ open: false, status: 'closed' })
  const instance: ModalInstance = { id: () => config.id?.(), get: store.get, toggle: toggle as ModalToggle }
  const handle = () => config.handle?.()
  const owner = () => config.owner() ?? handle()?.get().open
  /** One that another modal took over from may be gone only after that has opened. */
  const events = reportTo(handle, ({ follower }) => follower() === hear, config.events)

  /** Bumped by every open and close, so one toggled again before it finished does not report. */
  let run = 0
  /** Its place among all the modals that opened. */
  let opening = 0
  /** Reports an open that finished while the modal was hidden. */
  let finish: (() => void) | undefined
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
  /** The last change was asked for while the modal was hidden, or right before by one that waits for its owner: the answer may come without anybody saying so. */
  let unanswered = false

  let phase: 'unmounted' | 'mounted' | 'suspended' = 'unmounted'
  /** Not from `suspend()` on, although that only counts a moment later. */
  let present = false
  /** Bumped by everything that overtakes a mount that waits for its parent. */
  let mounts = 0
  const waitingForThis: (() => void)[] = []
  /** Whether it opens once mounted, when somebody asked for that. */
  let wanted: boolean | undefined

  let forget: () => void = noop
  let followed: ModalHandle | undefined
  let unfollow: () => void = noop
  let lastId = config.id?.()

  function join() {
    if (forget === noop)
      forget = modals?.add?.(instance) ?? noop
  }

  function part() {
    forget()
    forget = noop
    follow(undefined)
    modals?.closed?.(instance)
  }

  /** It hears of its handle without waiting for a render. */
  function follow(next: ModalHandle | undefined) {
    if (next === followed)
      return
    unfollow()
    followed = next
    unfollow = next?.follow(hear) ?? noop
  }

  function hear() {
    if (config.awaitsProps && !lastOwned && owner())
      afterRender(sync)
    else
      sync()
  }

  /** A listener that throws stops it as well, and so does one that takes the modal away. */
  function stopped(next: boolean) {
    let stop = true
    asking = next
    try {
      stop = asksToStop(next ? events.beforeOpen : events.beforeClose)
    }
    finally {
      asking = undefined
      if (stop && phase !== 'unmounted') {
        wanted = !next
        tell(!next, true)
        /** A handle takes it back at once, and lets nobody know: asked again before the next `sync()`, it would seem unchanged. */
        lastOwned = owner()
        events.stopped(next)
        settle('stopped', next)
      }
    }
    return stop || phase === 'unmounted'
  }

  function setOpen(next: boolean) {
    /** From inside `beforeOpen` or `beforeClose`, only `stop()` keeps the change they are asked about from happening. */
    if (asking !== undefined)
      return
    overtake(next)
    if (waitsForMount(next) || next === store.get().open || (waiting && next === asked) || stopped(next))
      return
    const owned = owner()
    if (!controlled || owned === undefined || owned === next) {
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
      afterRender(answered)
    else
      answered()
  }

  /** Nothing opens where it is not seen, but a modal that is hidden while it is open closes. */
  function waitsForMount(next: boolean) {
    return phase === 'unmounted' || (phase === 'suspended' && (next || !store.get().open))
  }

  function startsOpen() {
    return wanted ??= defaultOpen?.() ?? false
  }

  /** What was asked for last while it waits. */
  function awaited() {
    return told ?? owner() ?? startsOpen()
  }

  function tell(open: boolean, bounced = false) {
    told = open
    events.openChange(open, bounced)
  }

  function sync() {
    /** Opened in one render with it, the modal it is declared in goes below it. */
    parent?.sync()
    if (present)
      follow(handle())
    const id = config.id?.()
    if (id !== lastId) {
      lastId = id
      modals?.changed?.(instance)
    }
    const owned = owner()
    if (owned === lastOwned)
      return
    lastOwned = owned
    told = undefined
    const next = !!owned
    if (asked === !next)
      asked = undefined
    if (waitsForMount(next)) {
      if (!next)
        settle('toggled-again', true)
      return
    }
    if (next === store.get().open)
      return
    /** Destroyed, its handle takes the modal away without asking it, also when the props change before the framework gets to that. */
    if (!next && handle()?.get().status === 'closed')
      return
    if (next !== asked && stopped(next))
      return
    change(next)
  }

  function change(next: boolean, starting = false) {
    asked = undefined
    settle('toggled-again', !next)
    const current = ++run
    /** Whoever heard of the last step may have toggled it again, or taken it away. */
    const overtaken = () => current !== run
    finish = undefined
    wanted = next
    if (next)
      opening = ++openings
    store.set({ open: next })
    setStatus(next ? 'opening' : 'closing')
    if (overtaken())
      return
    if (next)
      transitions.open(done)
    else
      transitions.close(done)
    if (next !== (told ?? owner()) && !starting) {
      tell(next)
      /** Some owners have changed by now, and can change back before the next `sync()`. */
      lastOwned = owner()
    }

    function done() {
      if (overtaken())
        return
      if (next && phase === 'suspended') {
        finish = done
        return
      }
      setStatus(next ? 'opened' : 'closed')
      if (overtaken())
        return
      /** Before the event, in which its framework may take the component away. */
      settle(next ? 'opened' : 'closed', next)
      if (next)
        events.opened()
      else
        events.closed()
    }
  }

  function setStatus(status: ModalStatus) {
    if (status === store.get().status)
      return
    store.set({ status })
    if (status === 'opening')
      modals?.opened?.(instance)
    else if (status === 'closed')
      modals?.closed?.(instance)
    else
      modals?.changed?.(instance)
    events.statusChange(status)
  }

  /** Answers who waits for this change. */
  function settle(result: ModalOpenResult | ModalCloseResult, show: boolean) {
    if (pending?.show !== show)
      return
    const { resolve } = pending
    pending = undefined
    resolve(result)
  }

  /** Ends the opposite of which nothing has come yet, because its owner has not answered or it waits for the mount. */
  function overtake(next: boolean) {
    unanswered = !present
    if (asked === !next) {
      asked = undefined
      tell(next)
      settle('toggled-again', !next)
    }
    if (waitsForMount(next)) {
      const before = awaited()
      wanted = next
      if (next !== before)
        tell(next)
      if (!next)
        settle('toggled-again', true)
    }
  }

  /** What was asked for last. */
  function heading() {
    if (waiting && asked !== undefined)
      return asked
    return waitsForMount(false) ? awaited() : store.get().open
  }

  function toggle(given?: boolean) {
    /** As the listener of a click, it gets the event. */
    const show = typeof given === 'boolean' ? given : !heading()
    if (asking === !show)
      return Promise.resolve(show ? 'already-opened' : 'already-closed')
    const { status } = store.get()
    overtake(show)
    settle('toggled-again', !show)
    if (status === (show ? 'opened' : 'closed') && show === store.get().open)
      return Promise.resolve(show ? 'already-opened' : 'already-closed')
    /** Shared by every toggle that asks for the same change. */
    pending ??= { show, ...createPending<ModalOpenResult | ModalCloseResult>() }
    const { promise } = pending
    setOpen(show)
    return promise
  }

  function mountNow() {
    const before = phase
    present = true
    if (before !== 'mounted') {
      join()
      follow(handle())
    }
    if (before === 'suspended') {
      const owned = owner()
      if (owned !== undefined) {
        /** What it holds now is its answer. */
        if (unanswered && told === !owned)
          lastOwned = told
        sync()
        if (unanswered)
          settle('toggled-again', !owned)
      }
      /** What was asked to open meanwhile goes above what was open before. */
      const current = mounts
      inOpeningOrder(store.get().open ? opening : ++openings, () => {
        if (current !== mounts)
          return
        phase = 'mounted'
        store.get().open ? resume() : start()
      })
    }
    else if (before === 'unmounted') {
      phase = 'mounted'
      start()
    }
    unanswered = false
    waitingForThis.splice(0).forEach(callback => callback())
  }

  function start() {
    if (phase !== 'mounted' || store.get().open)
      return
    resume()
    /** A two-way owner that was told while the modal was seen, and still holds the opposite, does not follow: the modal stays as it was. */
    const kept = controlled || unanswered || config.owner() === undefined ? undefined : told
    if ((kept ?? owner() ?? startsOpen()) && (asked || !stopped(true)))
      change(true, true)
  }

  function resume() {
    if (phase !== 'mounted')
      return
    if (store.get().open)
      modals?.opened?.(instance)
    transitions.resume?.()
    if (finish)
      afterRender(finish)
    finish = undefined
  }

  function unmount() {
    mounts++
    present = false
    if (phase === 'unmounted') {
      part()
      /** It may have been asked to open before it was mounted. */
      settle('destroyed', true)
      return
    }
    phase = 'unmounted'
    run++
    told = undefined
    asked = undefined
    waiting = false
    store.set({ open: false })
    setStatus('closed')
    part()
    settle('destroyed', true)
    settle('destroyed', false)
    transitions.release?.(true)
  }

  return {
    get: store.get,
    subscribe: store.subscribe,
    setOpen,
    sync,
    reportClosed() {
      /** What goes with its page closes its dialog, which is no wish of anybody. */
      if (present && store.get().open)
        change(false)
    },
    toggle: instance.toggle,
    join,
    mount() {
      const current = ++mounts
      if (parent)
        parent.whenMounted(() => current === mounts && mountNow())
      else
        mountNow()
    },
    whenMounted(callback) {
      if (present)
        callback()
      else
        waitingForThis.push(callback)
    },
    suspend() {
      mounts++
      present = false
      unanswered ||= waiting
      queueMicrotask(() => {
        /** It was only moved, or had its effects run twice. */
        if (present || phase !== 'mounted')
          return
        phase = 'suspended'
        part()
        transitions.release?.(false)
      })
    },
    unmount,
  }
}

function asksToStop(ask: (event: StoppableEvent) => void) {
  let stop = false
  ask({
    stop() {
      stop = true
    },
  })
  return stop
}

/** The events of a modal, which the handle that opens it hears as well. */
function reportTo(handle: () => ModalHandle | undefined, isFollowing: (handle: ModalHandle) => boolean, events: Partial<LifecycleEvents>): LifecycleEvents {
  function report() {
    const opener = handle()
    return opener && isFollowing(opener) ? opener.report : undefined
  }
  return {
    /** The handle comes first where a listener can open or close it again, and last where it can take the modal away. */
    openChange(open, bounced) {
      report()?.openChange(open)
      events.openChange?.(open, bounced)
    },
    beforeOpen: event => events.beforeOpen?.(event),
    opened() {
      events.opened?.()
      report()?.opened()
    },
    beforeClose: event => events.beforeClose?.(event),
    closed() {
      events.closed?.()
      report()?.closed()
    },
    stopped(opening) {
      events.stopped?.(opening)
      report()?.stopped(opening)
    },
    statusChange(status) {
      report()?.statusChange(status)
      events.statusChange?.(status)
    },
  }
}

export interface ModalLifecycleHooks {
  /** Shows the modal. A returned promise holds `opened` back until it settles, for example until an enter transition ends. */
  open: () => unknown
  /** Hides the modal. A returned promise holds `closed` back until it settles. */
  close: () => unknown
}

/** The transitions of a modal that shows itself: its hooks run once `mount()` told that it is in the page, and it rendered the new state. */
export function createHookTransitions(hooks: ModalLifecycleHooks, afterRender: AfterRender) {
  /** What waits for `mount()`, until that has come. */
  let waiting: (() => void)[] | undefined = []
  /** Only the last open or close asked for before the render runs its hook, and none once unmounted. */
  let latest = 0
  let open = false
  /** What was asked for last, which a hidden page renders only once it is back. */
  let wanted = false
  let away = false
  /** Its `open` hook ran last. */
  let shown = false
  /** Closed by `hide()`, and not shown since. */
  let hidden = false

  /** Nobody waits for it: a hook that throws at once must not end what called this. */
  const call = (hook: keyof ModalLifecycleHooks) => (async () => hooks[hook]())().catch(ignoreAbort)

  function after(next: boolean) {
    async function run(done: () => void) {
      open = next
      try {
        /** One that went with its page is closed, and opens once that is back. */
        if (!away && (next || !hidden)) {
          hidden = false
          shown = next
          await (next ? hooks.open() : hooks.close())
        }
      }
      catch (error) {
        ignoreAbort(error)
      }
      finally {
        done()
      }
    }
    return (done: () => void) => {
      wanted = next
      const id = ++latest
      /** With the render and not a moment later: what the app does right after that can be to focus a field in the modal. */
      const start = () => afterRender(() => id === latest && void run(done))
      if (waiting)
        waiting.push(start)
      else
        start()
    }
  }

  return {
    open: after(true),
    close: after(false),
    /** Also shows a modal again that went with `hide()`. */
    mount() {
      const starts = waiting ?? []
      waiting = undefined
      starts.forEach(start => start())
      if (!away)
        return
      away = false
      const id = latest
      afterRender(() => {
        if (away || shown || id !== latest || !open || !wanted)
          return
        hidden = false
        shown = true
        call('open')
      })
    },
    /** For a modal that goes together with the part of the page it is in, while its elements are still there: what it opened would cover the page. */
    hide() {
      if (shown) {
        call('close')
        shown = false
        hidden = true
      }
      away = true
    },
    release(gone: boolean) {
      if (!gone)
        return
      latest++
      open = false
      shown = false
      /** Preact 11 unmounts what it only hides. Back again, the modal opens by itself, and `mount()` would show it a second time. */
      away = false
    },
  }
}
