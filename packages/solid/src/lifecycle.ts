import type { AfterRender, LifecycleConfig, ModalId, ModalLifecycleHooks, ModalToggle, StoppableEvent } from '@final-modal/core'
import type { Accessor } from 'solid-js'
import type { ModalContextValue } from './modals'
import { createHookTransitions, createLifecycle } from '@final-modal/core'
import { createMemo, untrack, useContext } from 'solid-js'
import { contextOf, EntryContext, ParentContext, useAppModals } from './modals'
import { connect, createRendering } from './rendering'

/** What every modal component takes, also one of your own. */
export interface ModalLifecycleProps {
  /**
   * Whether it is open. With it, only you open and close the modal: `onOpenChange` tells when the modal wants to.
   * To refuse, stop `onBeforeOpen` or `onBeforeClose`: what waits for `close()` learns of that, and not of a request you ignore.
   */
  open?: boolean | undefined
  /** Open once mounted, when `open` is not given. */
  defaultOpen?: boolean | undefined
  /** The modal opened or closed, or asks for it when `open` is given. */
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

export const LIFECYCLE_PROPS = ['open', 'defaultOpen', 'onOpenChange', 'modalId', 'onBeforeOpen', 'onOpened', 'onBeforeClose', 'onClosed'] as const

/** The modal opened from code that this one shows, unless it has an `open` of its own. */
export function useEntry(props: ModalLifecycleProps) {
  const entry = useContext(EntryContext)
  return () => props.open === undefined ? entry : null
}

/** `given` are the props as `connect()` hands them over. */
export function lifecycleConfig(given: ModalLifecycleProps, afterRender: AfterRender): Omit<LifecycleConfig, 'transitions'> {
  const entry = useEntry(given)

  return {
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
}

export interface UseModalLifecycleReturn extends ModalContextValue {
  isOpen: Accessor<boolean>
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
 * @example
 * ```tsx
 * function Drawer(props: ParentProps<ModalLifecycleProps>) {
 *   let dialog!: HTMLDialogElement
 *   const modal = useModalLifecycle(props, {
 *     open: () => dialog.showModal(),
 *     close: () => dialog.close(),
 *   })
 *   return (
 *     <dialog ref={dialog} onClose={modal.reportClosed}>
 *       <ModalContextProvider modal={modal}>{props.children}</ModalContextProvider>
 *     </dialog>
 *   )
 * }
 * ```
 */
export function useModalLifecycle(props: ModalLifecycleProps, hooks: ModalLifecycleHooks): UseModalLifecycleReturn {
  const given: ModalLifecycleProps = {}
  const { afterRender, follow } = createRendering()
  const transitions = createHookTransitions(hooks, afterRender)
  const lifecycle = createLifecycle({ ...lifecycleConfig(given, afterRender), transitions })
  const state = follow(lifecycle)
  const isOpen = createMemo(() => state().open)
  const context = contextOf(lifecycle)

  connect(props, LIFECYCLE_PROPS, given, {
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

  const { setOpen, reportClosed, toggle } = lifecycle
  return { ...context, isOpen, setOpen, reportClosed, toggle }
}
