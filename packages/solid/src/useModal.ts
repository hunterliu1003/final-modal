import type { ModalCloseResult, ModalOpenResult, ModalStatus } from '@final-modal/core'
import type { Accessor, Component, ComponentProps } from 'solid-js'
import { createSignal, getOwner, onCleanup, onSettled } from 'solid-js'
import { FinalModal } from './FinalModal'
import { useAppModals } from './modals'
import { createSource, inOwnUpdate } from './rendering'

export type ModalComponent = Component<any>

type NoProps = Record<never, never>
type OwnProps<Props> = Props extends unknown ? Omit<Props, 'open' | 'defaultOpen' | 'keepMounted'> : never

/** What to render the modal with. Whether it is open is up to `open()` and `close()`. */
export type ModalComponentProps<C extends ModalComponent> = C extends () => unknown ? NoProps : OwnProps<ComponentProps<C>>

type Given<Props> = Props | (() => Props)
type PropsOption<Props> = NoProps extends Props ? { props?: Given<Props> | undefined } : { props: Given<Props> }
type Arguments<C extends ModalComponent, Options> = NoProps extends ModalComponentProps<C> ? [options?: Options] : [options: Options]

export type UseModalOptions<C extends ModalComponent = typeof FinalModal> = PropsOption<ModalComponentProps<C>> & {
  /** What to render: `FinalModal`, or a component that renders one modal, others only inside that one, or uses `useModalLifecycle()`. */
  component?: C | undefined
  /** Keep it mounted after it has closed, and after the component that called `useModal()` is gone. Call `destroy()` when it is no longer needed. */
  keepMounted?: boolean | undefined
  /** Open right away. */
  defaultOpen?: boolean | undefined
}

export interface UseModalReturn<C extends ModalComponent = typeof FinalModal> {
  /** Resolves once it has opened, or with why it did not. The props given here go over the ones in the options until the next `open()`. */
  open: (props?: Partial<ModalComponentProps<C>>) => Promise<ModalOpenResult>
  /** Resolves once it has closed, or with why it did not. */
  close: () => Promise<ModalCloseResult>
  /** Takes it away at once, without its transition and its events. It can be opened again. */
  destroy: () => void
  status: Accessor<ModalStatus>
}

interface LooseOptions {
  component?: ModalComponent
  props?: object
  keepMounted?: boolean
  defaultOpen?: boolean
}

/** Always the same one: a kept modal that opens again without props keeps its content as it is. */
const nothing = {}

/**
 * Creates a modal to open from code, in a component or outside of one, such as in a module that several components import. The
 * one of a module takes a `ModalsContainer` outside of every `ModalsProvider` to render it.
 *
 * Give `props` that change as getters, or all of them as a function: while it is open, it follows them. `onSettled` is too late
 * to create a modal, but not to open it.
 */
export function useModal<C extends ModalComponent = typeof FinalModal>(...[options]: Arguments<C, UseModalOptions<C>>): UseModalReturn<C> {
  const { component = FinalModal, props = {}, keepMounted = false, defaultOpen = false }: LooseOptions = options ?? {}
  const [opened, setOpened] = createSignal<object>(nothing, { name: 'final-modal.props' })
  const handle = useAppModals().createHandle({ component, props, opened }, { keepAlive: keepMounted })
  const { get, subscribe, close, destroy } = handle
  const status = createSource({ name: 'status', get: () => get().status, subscribe })

  if (!getOwner()) {
    if (defaultOpen)
      handle.start()
  }
  else {
    if (defaultOpen)
      onSettled(handle.start)
    if (!keepMounted)
      onCleanup(destroy)
  }

  return {
    open(given = nothing) {
      /** `onClick={modal.open}` gives it the event. */
      const own = given instanceof Event ? nothing : given
      inOwnUpdate(() => setOpened(() => own))
      return handle.open()
    },
    close,
    destroy,
    status,
  }
}
