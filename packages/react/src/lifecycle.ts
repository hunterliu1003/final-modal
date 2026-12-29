import type { AfterRender, LifecycleConfig, ModalId, ModalInstance, ModalLifecycleHooks, ModalToggle, StoppableEvent } from '@final-modal/core'
import type { RefObject } from 'react'
import type { AppModalEntry, ModalContextValue } from './modals'
import { createHookTransitions, createLifecycle } from '@final-modal/core'
import { useContext, useMemo, useState } from 'react'
import { useAfterRender, useIsomorphicLayoutEffect, useLatest, useMount, useSource } from './hooks'
import { EntryContext, ModalsContext } from './modals'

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

export function useEntry({ open }: ModalLifecycleProps) {
  const entry = useContext(EntryContext)
  return open === undefined ? entry : undefined
}

export function lifecycleConfig(latest: RefObject<Rendered>, afterRender: AfterRender): Pick<LifecycleConfig, 'owner' | 'defaultOpen' | 'ask' | 'events'> {
  const props = () => latest.current.props
  const report = () => latest.current.entry?.handle.report

  return {
    owner: () => props().open ?? latest.current.entry?.handle.get().open,
    defaultOpen: props().defaultOpen,
    ask: afterRender,
    events: {
      openChange(open, bounced) {
        report()?.openChange(open)
        /** A change that was stopped only concerns an owner that already made it. */
        if (!bounced || props().open === !open)
          props().onOpenChange?.(open)
      },
      beforeOpen: event => props().onBeforeOpen?.(event),
      opened() {
        props().onOpened?.()
        report()?.opened()
      },
      beforeClose: event => props().onBeforeClose?.(event),
      closed() {
        props().onClosed?.()
        report()?.closed()
      },
      stopped: opening => report()?.stopped(opening),
      statusChange: status => report()?.statusChange(status),
    },
  }
}

/** Makes a modal known to `useModals()`, and follows the handle that opens it without waiting for a render. */
export function useRegistered(modal: ModalInstance, modalId: ModalId | undefined, entry: AppModalEntry | undefined, sync: () => void) {
  const modals = useContext(ModalsContext)
  useIsomorphicLayoutEffect(() => {
    const forget = modals.add(modal)
    const unfollow = entry?.handle.follow(sync)
    return () => {
      unfollow?.()
      forget()
    }
  }, [modals, modal, entry, sync])
  useIsomorphicLayoutEffect(() => modals.renamed(modal), [modals, modal, modalId])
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
 *     <dialog ref={dialog} onClose={modal.reportClosed}>
 *       <ModalContextProvider modal={modal}>{children}</ModalContextProvider>
 *     </dialog>
 *   )
 * }
 * ```
 */
export function useModalLifecycle(props: ModalLifecycleProps, hooks: ModalLifecycleHooks): UseModalLifecycleReturn {
  const entry = useEntry(props)
  const latest = useLatest({ props, entry, hooks })
  const afterRender = useAfterRender()
  const modals = useContext(ModalsContext)
  const [{ lifecycle, transitions, instance }] = useState(() => {
    const transitions = createHookTransitions({
      open: () => latest.current.hooks.open(),
      close: () => latest.current.hooks.close(),
    }, afterRender)
    const config = lifecycleConfig(latest, afterRender)
    const lifecycle = createLifecycle({
      ...config,
      events: {
        ...config.events,
        statusChange(status) {
          if (status === 'opening')
            registry.opened()
          else if (status === 'closed')
            registry.closed()
          config.events.statusChange(status)
        },
      },
      transitions,
    })
    const instance: ModalInstance = { id: () => latest.current.props.modalId, get: lifecycle.get, toggle: lifecycle.toggle }
    const registry = modals.registryOf(instance)
    return { lifecycle, transitions, instance }
  })
  const { open, status } = useSource(lifecycle)

  useRegistered(instance, props.modalId, entry, lifecycle.sync)
  useMount(() => {
    lifecycle.mount()
    transitions.mount()
  }, () => {
    transitions.unmount()
    lifecycle.unmount()
  })
  useIsomorphicLayoutEffect(lifecycle.sync)

  return useMemo(() => {
    const { setOpen, reportClosed, toggle } = lifecycle
    return { isOpen: open, status, close: () => toggle(false), setOpen, reportClosed, toggle }
  }, [lifecycle, open, status])
}
