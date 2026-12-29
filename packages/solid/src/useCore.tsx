import type { AfterRender, LifecycleConfig, LifecycleState, ModalToggle } from '@final-modal/core'
import type { Accessor } from 'solid-js'
import type { ModalLifecycleProps } from './lifecycle'
import type { ModalContextValue } from './modals'
import { createEffect, createMemo, createRenderEffect, createSignal, onCleanup, untrack, useContext } from 'solid-js'
import { EntryContext, ParentContext, useAppModals } from './modals'
import { createSource, inOwnUpdate } from './rendering'

interface Core<State extends LifecycleState> {
  get: () => Readonly<State>
  subscribe: (listener: () => void) => () => void
  toggle: ModalToggle
  sync: () => void
  mount: () => void
  suspend: () => void
  unmount: () => void
}

interface Connection<State extends LifecycleState> {
  /** Leaves the page together with the modal. */
  marker: Accessor<Node | undefined>
  /** What to look at in place of the marker. */
  place?: () => Node | null | undefined
  /** What the modal shows before core tells of a change. */
  initial?: Accessor<Readonly<State>>
  /** Called when something else is shown in place of the modal. */
  takeOut?: () => void
}

/** Stands where it is rendered. Not the text node that a portal leaves there: Solid may use that for other text. */
export function createMarker(): Accessor<Node | undefined> {
  return createMemo(() => document.createComment(''), { ssrSource: 'client', loadingValue: undefined })
}

/** The modal opened from code that this one shows, unless it has an `open` of its own. */
export function useEntry(props: ModalLifecycleProps) {
  const entry = useContext(EntryContext)
  return () => props.open === undefined ? entry : null
}

/** Ties a component to something of core, which it creates with the `config`. `names` are the props that core asks for. */
export function useCore<Props extends ModalLifecycleProps>(props: Props, names: readonly (keyof Props)[]) {
  /** The props as they were rendered last: core asks for them at any time, also where nothing can wait for one that still loads. */
  const given = {} as Props
  const entry = useEntry(given)

  const queue: (() => void)[] = []
  let asked = 0
  let planned = false
  let write: () => void

  function render() {
    if (planned)
      return
    planned = true
    inOwnUpdate(() => {
      planned = false
      write()
    })
  }

  const afterRender: AfterRender = (callback) => {
    queue.push(callback)
    asked++
    render()
  }

  const config: Omit<LifecycleConfig, 'transitions'> = {
    owner: () => given.open,
    defaultOpen: () => given.defaultOpen,
    controlled: true,
    modals: useAppModals(),
    id: () => given.modalId,
    handle: () => entry()?.handle,
    parent: useContext(ParentContext) ?? undefined,
    afterRender,
    /** Solid warns about what a listener reads when an effect opens the modal. */
    events: {
      openChange(open, bounced) {
        /** A change that was stopped only concerns an owner that already made it. */
        if (!bounced || given.open === !open)
          untrack(() => given.onOpenChange?.(open))
      },
      beforeOpen: event => untrack(() => given.onBeforeOpen?.(event)),
      opened: () => untrack(() => given.onOpened?.()),
      beforeClose: event => untrack(() => given.onBeforeClose?.(event)),
      closed: () => untrack(() => given.onClosed?.()),
    },
  }

  function connect<State extends LifecycleState>(core: Core<State>, { marker, place = marker, initial = core.get, takeOut }: Connection<State>) {
    const [state, setState] = createSignal(() => initial())
    const [due, setDue] = createSignal(0)
    let done = 0
    let mounted = false
    let wasInPage = false
    let away = false

    /** Together: Solid can hold an update back until what it renders has loaded. */
    write = () => {
      setState(core.get)
      setDue(asked)
    }
    onCleanup(core.subscribe(render))
    createEffect(() => [due(), state()] as const, ([due]) => {
      queue.splice(0, due - done).forEach(inOwnUpdate)
      done = due
    })

    /** A `<Loading on>` that shows its fallback again takes out what stands in it, without telling the components inside. None of their effects run until it is back. */
    function check() {
      const node = place()
      if (!mounted || !node)
        return
      wasInPage ||= node.isConnected
      if (!wasInPage || away === !node.isConnected)
        return
      away = !away
      if (away) {
        core.suspend()
        takeOut?.()
      }
      else {
        core.mount()
      }
    }

    /** Solid holds this back while a prop loads, as it would an element with that attribute, and while something else is shown in place of the modal. */
    let gone = false
    createRenderEffect(() => {
      marker()
      /** Not held back: it may be hidden, and be asked to open before it is back. */
      if (mounted)
        inOwnUpdate(check)
      return names.map(name => props[name])
    }, (values) => {
      names.forEach((name, i) => {
        given[name] = values[i]!
      })
      inOwnUpdate(() => {
        if (gone)
          return
        core.sync()
        if (!mounted) {
          mounted = true
          core.mount()
        }
        check()
      })
    }, { schedule: true })

    createEffect(() => state().status === 'closed' ? undefined : marker(), (node) => {
      if (!node)
        return
      inOwnUpdate(check)
      const observer = new MutationObserver(check)
      for (const root of [document, node.getRootNode()])
        observer.observe(root, { childList: true, subtree: true })
      return () => observer.disconnect()
    })

    onCleanup(() => {
      gone = true
      mounted = false
      core.unmount()
    })

    /** Apart from the update of the modal itself or of the page: what loads there or in the content would hold the others back. */
    const status = createSource({ get: () => core.get().status, subscribe: core.subscribe }, () => initial().status)
    const context: ModalContextValue = {
      close: () => inOwnUpdate(() => core.toggle(false)),
      status,
    }

    return {
      state,
      context,
      /** It was moved in the page, which takes the focus and its place in the top layer. */
      moved: () => inOwnUpdate(() => mounted && !away && core.mount()),
    }
  }

  return { given, config, connect }
}
