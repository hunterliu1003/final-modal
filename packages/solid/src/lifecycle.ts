import type { ModalId, ModalLifecycleHooks, ModalToggle, StoppableEvent } from '@final-modal/core'
import type { Accessor } from 'solid-js'
import type { ModalContextValue } from './modals'
import { createHookTransitions, createLifecycle } from '@final-modal/core'
import { createMemo, createRenderEffect } from 'solid-js'
import { frames } from './modals'
import { createMarker, useCore } from './useCore'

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
 * They also run, without any event, when an open modal is hidden or removed together with the part of the page it is in, and
 * when that is back.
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
 *     <dialog ref={dialog} onClose={event => event.currentTarget.open || modal.reportClosed()}>
 *       <ModalContextProvider modal={modal}>{props.children}</ModalContextProvider>
 *     </dialog>
 *   )
 * }
 * ```
 */
export function useModalLifecycle(props: ModalLifecycleProps, hooks: ModalLifecycleHooks): UseModalLifecycleReturn {
  const { config, connect } = useCore(props, LIFECYCLE_PROPS)
  const transitions = createHookTransitions(hooks, config.afterRender)
  const lifecycle = createLifecycle({ ...config, transitions })
  const marker = createMarker()
  const { state, context, guard, followProps } = connect({
    ...lifecycle,
    mount() {
      transitions.mount()
      lifecycle.mount()
    },
    suspend() {
      transitions.hide()
      lifecycle.suspend()
    },
    unmount() {
      transitions.hide()
      lifecycle.unmount()
    },
  }, { marker, place: () => marker()?.parentNode })
  /** Not part of what the app renders: the `<Errored>` around it hears through this of a prop that throws. */
  createRenderEffect(guard(followProps) as Accessor<undefined>, () => {})

  const { setOpen, reportClosed, toggle } = lifecycle
  const modal = { ...context, isOpen: createMemo(() => state().open), setOpen, reportClosed, toggle }
  frames.set(modal, { guard, marker })
  return modal
}
