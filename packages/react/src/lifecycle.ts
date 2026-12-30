import type { AfterRender, LifecycleConfig, ModalId, ModalLifecycleHooks, ModalParent, ModalToggle, StoppableEvent } from '@final-modal/core'
import type { RefObject } from 'react'
import type { AppModalEntry, AppModals, ModalContextValue } from './modals'
import { createHookTransitions, createLifecycle } from '@final-modal/core'
import { useContext, useMemo, useState } from 'react'
import { useAfterRender, useIsomorphicLayoutEffect, useLatest, useMount, useSource } from './hooks'
import { EntryContext, ModalsContext, ParentContext } from './modals'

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

interface Rendered {
  props: ModalLifecycleProps
  /** Set when `useModal()` or `createModal()` opens it. */
  entry: AppModalEntry | undefined
}

/** The modal opened from code that this one shows, unless it has an `open` of its own. */
export function useEntry({ open }: ModalLifecycleProps) {
  const entry = useContext(EntryContext)
  return open === undefined ? entry : undefined
}

export function lifecycleConfig(latest: RefObject<Rendered>, modals: AppModals, parent: ModalParent | undefined, afterRender: AfterRender): Omit<LifecycleConfig, 'transitions'> {
  const props = () => latest.current.props

  return {
    owner: () => props().open,
    defaultOpen: () => props().defaultOpen,
    controlled: true,
    modals,
    id: () => props().modalId,
    handle: () => latest.current.entry?.handle,
    awaitsProps: true,
    parent,
    afterRender,
    events: {
      openChange(open, bounced) {
        /** A change that was stopped only concerns an owner that already made it. */
        if (!bounced || props().open === !open)
          props().onOpenChange?.(open)
      },
      beforeOpen: event => props().onBeforeOpen?.(event),
      opened: () => props().onOpened?.(),
      beforeClose: event => props().onBeforeClose?.(event),
      closed: () => props().onClosed?.(),
    },
  }
}

export interface UseModalLifecycleReturn extends ModalContextValue {
  isOpen: boolean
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
 * They also run, without any event, when an open modal is hidden or removed together with the part of the page it is in, and
 * when that is back.
 *
 * Focus, Esc, the scroll of the page and its place among other modals stay up to you: a native `<dialog>` brings most of that.
 * @example
 * ```tsx
 * function Drawer({ children, ...props }: ModalLifecycleProps & { children: ReactNode }) {
 *   const dialog = useRef<HTMLDialogElement>(null)
 *   const modal = useModalLifecycle(props, {
 *     open: () => dialog.current!.showModal(),
 *     close: () => dialog.current!.close(),
 *   })
 *   return (
 *     <dialog ref={dialog} onClose={event => event.currentTarget.open || modal.reportClosed()}>
 *       <ModalContextProvider modal={modal}>{children}</ModalContextProvider>
 *     </dialog>
 *   )
 * }
 * ```
 */
export function useModalLifecycle(props: ModalLifecycleProps, hooks: ModalLifecycleHooks): UseModalLifecycleReturn {
  const latest = useLatest({ props, entry: useEntry(props), hooks })
  const afterRender = useAfterRender()
  const modals = useContext(ModalsContext)
  const parent = useContext(ParentContext)
  const [{ lifecycle, transitions }] = useState(() => {
    const transitions = createHookTransitions({
      open: () => latest.current.hooks.open(),
      close: () => latest.current.hooks.close(),
    }, afterRender)
    return { lifecycle: createLifecycle({ ...lifecycleConfig(latest, modals, parent, afterRender), transitions }), transitions }
  })
  const { open, status } = useSource(lifecycle)

  useMount({
    mount() {
      lifecycle.mount()
      transitions.mount()
    },
    suspend() {
      transitions.hide()
      lifecycle.suspend()
    },
    unmount: lifecycle.unmount,
  })
  useIsomorphicLayoutEffect(lifecycle.sync)

  return useMemo(() => {
    const { setOpen, reportClosed, toggle } = lifecycle
    return { isOpen: open, status, close: () => void toggle(false), setOpen, reportClosed, toggle }
  }, [lifecycle, open, status])
}
