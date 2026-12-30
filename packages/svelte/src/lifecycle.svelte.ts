import type { AfterRender, Lifecycle, LifecycleConfig, ModalId, ModalLifecycleHooks, ModalToggle, StoppableEvent } from '@final-modal/core'
import type { AppModalEntry, ModalContextValue } from './modals.js'
import { createHookTransitions, createLifecycle } from '@final-modal/core'
import { onMount, untrack } from 'svelte'
import { getModals, getParent, getRenderedEntry, readable } from './modals.js'

/** What every modal component takes, also one of your own. */
export interface ModalLifecycleProps {
  /** Whether it is open. With `bind:open` it follows the modal, which also closes by itself. To refuse, stop `onBeforeOpen` or `onBeforeClose`. */
  open?: boolean | undefined
  /** The modal opened or closed, other than by `open`. */
  onOpenChange?: ((open: boolean) => void) | undefined
  /** For `useModals()` to open and close it from elsewhere. */
  modalId?: ModalId | undefined
  /** Before it opens. `event.stop()` keeps it closed. */
  onBeforeOpen?: ((event: StoppableEvent) => void) | undefined
  /** Its enter transition has ended. */
  onOpened?: (() => void) | undefined
  /** Before it closes. `event.stop()` keeps it open. */
  onBeforeClose?: ((event: StoppableEvent) => void) | undefined
  /** Its leave transition has ended. */
  onClosed?: (() => void) | undefined
}

/** What an effect asks for belongs to the next render: only what was asked for before this one began is called back in its effects. */
function createAfterRender(): AfterRender {
  let asked = $state(0)
  /** `asked` as this render began: the effect of a modal inside can change that before the second effect here has run. */
  let began = $state(0)
  let count = 0
  const waiting: (() => void)[] = []
  const rendered: (() => void)[] = []

  $effect.pre(() => {
    began = asked
    rendered.push(...waiting.splice(0))
  })
  $effect(() => {
    if (began)
      untrack(() => rendered.splice(0).forEach(callback => callback()))
  })

  return (callback) => {
    waiting.push(callback)
    /** Not `asked++`, which an effect that opens the modal would follow. */
    asked = ++count
  }
}

type GetEntry = () => AppModalEntry | undefined

/** What opens this modal from code, if anything does: one that is given an `open` is up to whoever gives it. */
export function entryFor(open: boolean | undefined): GetEntry {
  const rendered = getRenderedEntry()
  let follows = $state(open === undefined)
  if (rendered) {
    onMount(() => {
      /** One that takes the place of another is opened from code as well, although a bound `open` has a value by then. */
      follows ||= rendered.modals === 0
      if (!follows)
        return
      rendered.modals = (rendered.modals ?? 0) + 1
      return () => {
        rendered.modals!--
      }
    })
  }
  return () => follows ? rendered?.entry : undefined
}

/** jsdom before 31 does not have `reportError()`. */
export function report(error: unknown) {
  if (typeof reportError === 'function')
    reportError(error)
  else
    console.error(error)
}

/** As with the listener of an event, an error in a callback is reported. Thrown, it would stop the effects of the page that come after it. */
function call(callback: () => void, event?: StoppableEvent) {
  try {
    untrack(callback)
  }
  catch (error) {
    event?.stop()
    report(error)
  }
}

/**
 * For core, which asks for the props whenever it likes. After `photo = undefined`, a modal in `{#if photo}` stays until Svelte renders again, and gives
 * the focus back even later: what cannot be read any more is as it was rendered last. An effect that opens or closes a modal must not follow them.
 */
function readProps<Props extends object>(props: () => Props): () => Props {
  /** A copy: from `$props()` itself, or a `$state`, each value would only be read later, by core. */
  const read = () => ({ ...props() })
  let rendered: Props | undefined
  let gone = false
  $effect.pre(() => {
    rendered = read()
    gone = false
    return () => {
      gone = true
    }
  })
  return () => {
    if (rendered && gone)
      return rendered
    try {
      return untrack(read)
    }
    catch (error) {
      if (rendered)
        return rendered
      throw error
    }
  }
}

export function lifecycleConfig<Props extends ModalLifecycleProps>(props: () => Props, entry: GetEntry): Omit<LifecycleConfig, 'transitions'> & { options: () => Props } {
  const options = readProps(props)

  /** In JavaScript it may be what the modal shows, as in `open={photo}`. */
  const owner = () => {
    const { open } = options()
    return untrack(entry) || open == null ? undefined : !!open
  }

  return {
    options,
    owner,
    modals: getModals(),
    id: () => options().modalId,
    handle: () => untrack(entry)?.handle,
    parent: getParent(),
    afterRender: createAfterRender(),
    events: {
      openChange(open, bounced) {
        /** A change that was stopped only concerns an owner that already made it. */
        if (!bounced || owner() === !open)
          call(() => options().onOpenChange?.(open))
      },
      beforeOpen: event => call(() => options().onBeforeOpen?.(event), event),
      opened: () => call(() => options().onOpened?.()),
      beforeClose: event => call(() => options().onBeforeClose?.(event), event),
      closed: () => call(() => options().onClosed?.()),
    },
  }
}

/** Lets a modal of core live as long as its component. */
export function connect(props: () => object, { mount, sync, unmount }: { mount: () => void, sync: () => void, unmount: () => void }) {
  /** Apart from `mount`, which can throw. */
  onMount(() => unmount)
  onMount(mount)
  $effect(() => {
    try {
      /** One by one: `$props()` itself, or a `$state`, is followed only in what is read from it. */
      Object.values(props())
    }
    catch {
      /** Before Svelte 5.35.4 this still runs after `photo = undefined` in `onClosed`, although the modal goes with that. */
    }
    untrack(sync)
  })
}

/**
 * Lets a component that `useModal()` opened open and close its modal by its own `open` as well, as where it is declared.
 * For that to be a change, `open` also has to hold what `useModal()` made of the modal.
 */
export function followOpen(entry: GetEntry, { get, subscribe, setOpen }: Pick<Lifecycle, 'get' | 'subscribe' | 'setOpen'>, open: () => boolean | undefined, write: (open: boolean) => void) {
  const read = readable({ get, subscribe })
  const differs = () => !!open() !== get().open
  let last = untrack(open)
  $effect(() => {
    if (!entry())
      return
    read()
    open()
    untrack(() => {
      if (open() !== last && differs())
        setOpen(!!open())
      if (differs())
        write(get().open)
      last = open()
    })
  })
}

/** Read `isOpen` and `status` from the object, and do not destructure them: they would not change any more. */
export interface UseModalLifecycleReturn extends ModalContextValue {
  readonly isOpen: boolean
  /** Opens or closes it from inside, after `onBeforeOpen` or `onBeforeClose` let it. */
  setOpen: (open: boolean) => void
  /** Tells that it already closed by itself, so `onBeforeClose` is not asked. */
  reportClosed: () => void
  /** Resolves once it has opened or closed. */
  toggle: ModalToggle
}

/**
 * Gives a modal of your own the props, events and promises of `FinalModal`, so that `useModal()` and `useModals()` open it too.
 * The hooks run once the new state has rendered. A promise they return holds `onOpened` and `onClosed` back until it settles.
 * `close` also runs, without any event, when an open modal is removed together with the part of the page it is in.
 *
 * Focus, Esc, the scroll of the page and its place among other modals stay up to you: a native `<dialog>` brings most of that.
 * @param props A function, because the modal follows them. `onOpenChange` is also where a bound `open` is written back.
 * @example
 * ```svelte
 * <script lang="ts">
 *   let { open = $bindable(), onOpenChange, children, ...props }: ModalLifecycleProps & { children: ModalChildren } = $props()
 *
 *   let dialog: HTMLDialogElement
 *   const modal = useModalLifecycle(() => ({
 *     ...props,
 *     open,
 *     onOpenChange(next) {
 *       open = next
 *       onOpenChange?.(next)
 *     },
 *   }), {
 *     open: () => dialog.showModal(),
 *     close: () => dialog.close(),
 *   })
 * </script>
 *
 * <!-- The event can come late, when the dialog is open again. -->
 * <dialog bind:this={dialog} onclose={event => event.currentTarget.open || modal.reportClosed()}>
 *   <ModalContextProvider {modal} {children} />
 * </dialog>
 * ```
 */
export function useModalLifecycle(props: () => ModalLifecycleProps, hooks: ModalLifecycleHooks): UseModalLifecycleReturn {
  const entry = entryFor(untrack(() => props().open))
  const config = lifecycleConfig(props, entry)
  const transitions = createHookTransitions(hooks, config.afterRender)
  const lifecycle = createLifecycle({ ...config, transitions })
  const read = readable(lifecycle)

  connect(props, {
    mount() {
      lifecycle.mount()
      transitions.mount()
    },
    sync: lifecycle.sync,
    unmount() {
      transitions.hide()
      lifecycle.unmount()
    },
  })

  followOpen(entry, lifecycle, () => props().open, (next) => {
    /** Without a value, the component may have no `open` to write. */
    if (props().open !== undefined)
      config.events.openChange?.(next, false)
  })

  const { setOpen, reportClosed, toggle } = lifecycle
  return {
    get isOpen() {
      return read().open
    },
    get status() {
      return read().status
    },
    close: () => void toggle(false),
    setOpen,
    reportClosed,
    toggle,
  }
}
