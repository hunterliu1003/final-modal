import type { ModalCloseResult, ModalOpenResult, ModalStatus } from '@final-modal/core'
import type { Component, ComponentProps } from 'svelte'
import { onDestroy } from 'svelte'
import FinalModal from './FinalModal.svelte'
import { getModals, isInComponent, onceMounted, readable } from './modals.js'

export type ModalComponent = Component<any, any, any>

type NoProps = Record<never, never>

/** Applied to each member of a union, so that props which depend on each other stay together. */
type OwnProps<Props> = Props extends unknown ? Omit<Props, 'open' | 'keepMounted'> : never
/** Without any props, `{}` would take everything. */
type SomeOf<Props> = Props extends unknown ? [keyof Props] extends [never] ? Record<string, never> : Partial<Props> : never
type Rest<Props, Given extends PropertyKey> = Props extends unknown ? Omit<Props, Given> & Partial<Props> : never
/** One that is given has its value: `undefined` for a required one is none. */
type Has<Props, Given extends PropertyKey> = Props extends unknown ? Pick<Props, Extract<keyof Props, Given>> : never

/** What to render the modal with. Whether it is open is up to `open()` and `close()`. */
export type ModalComponentProps<C extends ModalComponent> = OwnProps<ComponentProps<C>>

type PropName<C extends ModalComponent> = ModalComponentProps<C> extends infer Props ? Props extends unknown ? keyof Props : never : never
type GivenProps<C extends ModalComponent, Given extends PropName<C>> = Partial<Record<Given, unknown>> & SomeOf<ModalComponentProps<C>> & Has<ModalComponentProps<C>, NoInfer<Given>>

/** `Given` are the names of the props that the options have. */
export interface UseModalOptions<C extends ModalComponent = typeof FinalModal, Given extends PropName<C> = PropName<C>> {
  /** What to render: `FinalModal`, or a component that renders one modal, others only inside that one, or uses `useModalLifecycle()`. */
  component?: C | undefined
  /** An object, also one with getters or a `$state`, or a function: an open modal follows them. `open()` takes the props that are left out. */
  props?: GivenProps<C, Given> | (() => GivenProps<C, Given>) | undefined
  /** Keep it mounted after it has closed, and after the component that called `useModal()` is gone. Call `destroy()` when it is no longer needed. */
  keepMounted?: boolean | undefined
  /** Open right away. */
  defaultOpen?: (NoProps extends Rest<ModalComponentProps<C>, Given> ? boolean : false) | undefined
}

type OpenArguments<Props> = NoProps extends Props ? [props?: Props] : [props: Props]

/** Read `status` from the object, and do not destructure it: it would not change any more. */
export interface UseModalReturn<C extends ModalComponent = typeof FinalModal, Given extends PropName<C> = PropName<C>> {
  /** Resolves once it has opened, or with why it did not. The props given here go over the ones in the options until the next `open()`. */
  open: (...[props]: OpenArguments<Rest<ModalComponentProps<C>, Given>>) => Promise<ModalOpenResult>
  /** Resolves once it has closed, or with why it did not. */
  close: () => Promise<ModalCloseResult>
  /** Takes it away at once, without its transition and its events. It can be opened again. */
  destroy: () => void
  readonly status: ModalStatus
}

interface LooseOptions {
  component?: ModalComponent
  props?: object | (() => object)
  keepMounted?: boolean
  defaultOpen?: boolean
}

/**
 * Creates a modal to open from code, which a `ModalsContainer` renders. In a component it goes together with that one.
 * Elsewhere, such as in a module or an event handler, it belongs to the page.
 */
export function useModal<C extends ModalComponent = typeof FinalModal, Given extends PropName<C> = never>(options: UseModalOptions<C, Given> = {}): UseModalReturn<C, NoInfer<Given>> {
  const { component = FinalModal, props = {}, keepMounted = false, defaultOpen = false }: LooseOptions = options
  let opened = $state.raw<object>({})
  const handle = getModals().createHandle({
    component,
    props: () => typeof props === 'function' ? props() : props,
    opened: () => opened,
  }, { keepAlive: keepMounted })
  const read = readable(handle)

  if (isInComponent()) {
    if (defaultOpen)
      onceMounted(handle.start)
    if (!keepMounted)
      onDestroy(handle.destroy)
  }
  else if (defaultOpen) {
    handle.start()
  }

  return {
    open(next: object = {}) {
      /** `onclick={modal.open}` gives it the event. */
      opened = next instanceof Event ? {} : next
      return handle.open()
    },
    close: handle.close,
    destroy: handle.destroy,
    get status() {
      return read().status
    },
  }
}
