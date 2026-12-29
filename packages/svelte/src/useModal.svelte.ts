import type { ModalCloseResult, ModalOpenResult, ModalStatus } from '@final-modal/core'
import type { Component, ComponentProps } from 'svelte'
import { onDestroy } from 'svelte'
import FinalModal from './FinalModal.svelte'
import { getModals, isInComponent, onceMounted, readable } from './modals.js'

export type ModalComponent = Component<any, any, any>

type OwnProps<Props> = Props extends unknown ? Omit<Props, 'open' | 'keepMounted'> : never

/** What to render the modal with. Whether it is open is up to `open()` and `close()`. */
export type ModalComponentProps<C extends ModalComponent> = OwnProps<ComponentProps<C>>

type NoProps = Record<never, never>
type Latest<Props> = Props | (() => Props)
type PropsOption<Props> = NoProps extends Props ? { props?: Latest<Props> | undefined } : { props: Latest<Props> }
type Arguments<C extends ModalComponent> = NoProps extends ModalComponentProps<C> ? [options?: UseModalOptions<C>] : [options: UseModalOptions<C>]

/** `props` can be an object with getters, a `$state`, or a function: the modal follows them while it is open. */
export type UseModalOptions<C extends ModalComponent = typeof FinalModal> = PropsOption<ModalComponentProps<C>> & {
  /** What to render: `FinalModal`, or a component that renders one modal, others only inside that one, or uses `useModalLifecycle()`. */
  component?: C | undefined
  /** Keep it mounted after it has closed, and after the component that called `useModal()` is gone. Call `destroy()` when it is no longer needed. */
  keepMounted?: boolean | undefined
  /** Open right away. */
  defaultOpen?: boolean | undefined
}

/** Read `status` from the object, and do not destructure it: it would not change any more. */
export interface UseModalReturn<C extends ModalComponent = typeof FinalModal> {
  /** Resolves once it has opened, or with why it did not. The props given here go over the ones in the options until the next `open()`. */
  open: (props?: Partial<ModalComponentProps<C>>) => Promise<ModalOpenResult>
  /** Resolves once it has closed, or with why it did not. */
  close: () => Promise<ModalCloseResult>
  /** Takes it away at once, without its transition and its events. It can be opened again. */
  destroy: () => void
  readonly status: ModalStatus
}

interface LooseOptions {
  component?: ModalComponent
  props?: Latest<object>
  keepMounted?: boolean
  defaultOpen?: boolean
}

/**
 * Creates a modal to open from code, which a `ModalsContainer` renders. In a component it goes together with that one.
 * Elsewhere, such as in a module or an event handler, it belongs to the page.
 */
export function useModal<C extends ModalComponent = typeof FinalModal>(...[options]: Arguments<C>): UseModalReturn<C> {
  const { component = FinalModal, props = {}, keepMounted = false, defaultOpen = false }: LooseOptions = options ?? {}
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
    open(next = {}) {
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
