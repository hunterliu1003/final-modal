import type { ModalCloseResult, ModalOpenResult, ModalStatus } from '@final-modal/core'
import type { JSX } from '@solidjs/web'
import type { Accessor, Component, ComponentProps } from 'solid-js'
import { createSignal, getOwner, onCleanup, onSettled } from 'solid-js'
import { FinalModal } from './FinalModal'
import { useAppModals } from './modals'
import { createSource, inOwnUpdate } from './rendering'

/** As a union, or TypeScript would not infer the props of a generic component. */
export type ModalComponent = Component<any> | (() => JSX.Element)

type NoProps = Record<never, never>

/** Applied to each member of a union, so that props which depend on each other stay together. */
type OwnProps<Props> = Props extends unknown ? Omit<Props, 'open' | 'defaultOpen' | 'keepMounted'> : never
/** Without any props, `{}` would take everything. */
type SomeOf<Props> = Props extends unknown ? [keyof Props] extends [never] ? Record<string, never> : Partial<Props> : never
type Rest<Props, Given extends PropertyKey> = Props extends unknown ? Omit<Props, Given> & Partial<Props> : never
/** One that is given has its value: `undefined` for a required one is none. */
type Has<Props, Given extends PropertyKey> = Props extends unknown ? Pick<Props, Extract<keyof Props, Given>> : never

/** What to render the modal with. Whether it is open is up to `open()` and `close()`. */
export type ModalComponentProps<C extends ModalComponent> = C extends () => unknown ? NoProps : OwnProps<ComponentProps<C>>

type PropName<C extends ModalComponent> = ModalComponentProps<C> extends infer Props ? Props extends unknown ? keyof Props : never : never
type GivenProps<C extends ModalComponent, Given extends PropName<C>> = { [Name in Given]?: unknown } & SomeOf<ModalComponentProps<C>> & Has<ModalComponentProps<C>, NoInfer<Given>>

/** `Given` are the names of the props that the options have. */
export interface UseModalOptions<C extends ModalComponent = typeof FinalModal, Given extends PropName<C> = PropName<C>> {
  /** What to render: `FinalModal`, or a component that renders one modal, others only inside that one, or uses `useModalLifecycle()`. */
  component?: C | undefined
  /** Those that are the same each time, or change through a getter or a function that gives them all. `open()` takes the others. */
  props?: GivenProps<C, Given> | (() => GivenProps<C, Given>) | undefined
  /** Keep it mounted after it has closed, and after the component that called `useModal()` is gone. Call `destroy()` when it is no longer needed. */
  keepMounted?: boolean | undefined
  /** Open right away. */
  defaultOpen?: (NoProps extends Rest<ModalComponentProps<C>, Given> ? boolean : false) | undefined
}

type OpenArguments<Props> = NoProps extends Props ? [props?: Props] : [props: Props]

export interface UseModalReturn<C extends ModalComponent = typeof FinalModal, Given extends PropName<C> = PropName<C>> {
  /** Resolves once it has opened, or with why it did not. The props given here go over the ones in the options until the next `open()`. */
  open: (...[props]: OpenArguments<Rest<ModalComponentProps<C>, Given>>) => Promise<ModalOpenResult>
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
 * Give `props` that change as getters, or all of them as a function: while it is open, it follows them. JSX in them belongs in a
 * function as well. Created right away, it makes Solid warn of missing elements while a page from a server hydrates.
 *
 * `onSettled` is too late to create a modal, but not to open it.
 * @example
 * ```tsx
 * const { open } = useModal({
 *   props: { 'aria-label': 'Saved', 'children': () => <p>Saved {count()} files.</p> },
 * })
 * ```
 */
export function useModal<C extends ModalComponent = typeof FinalModal, Given extends PropName<C> = never>(options: UseModalOptions<C, Given> = {}): UseModalReturn<C, NoInfer<Given>> {
  const { component = FinalModal, props = {}, keepMounted = false, defaultOpen = false }: LooseOptions = options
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
    open(given: object = nothing) {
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
