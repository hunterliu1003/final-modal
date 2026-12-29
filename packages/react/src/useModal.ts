import type { ModalCloseResult, ModalOpenResult, ModalStatus, Store } from '@final-modal/core'
import type { ComponentProps, JSXElementConstructor } from 'react'
import type { AppModals, Content } from './modals'
import { createStore } from '@final-modal/core'
import { useContext, useMemo, useRef, useState } from 'react'
import { FinalModal } from './FinalModal'
import { useIsomorphicLayoutEffect, useSource, useStay } from './hooks'
import { ModalsContext, pageModals } from './modals'

export type ModalComponent = JSXElementConstructor<any>

type OwnProps<Props> = Props extends unknown ? Omit<Props, 'open' | 'defaultOpen' | 'keepMounted'> : never

/** What to render the modal with. Whether it is open is up to `open()` and `close()`. */
export type ModalComponentProps<C extends ModalComponent> = OwnProps<ComponentProps<C>>

type NoProps = Record<never, never>
type PropsOption<Props> = NoProps extends Props ? { props?: Props | undefined } : { props: Props }
type Arguments<C extends ModalComponent, Options> = NoProps extends ModalComponentProps<C> ? [options?: Options] : [options: Options]

export type CreateModalOptions<C extends ModalComponent = typeof FinalModal> = PropsOption<ModalComponentProps<C>> & {
  /** What to render: `FinalModal`, or a component that renders one modal, others only inside that one, or uses `useModalLifecycle()`. Another one is taken only while the modal is closed. */
  component?: C | undefined
  /** Keep it mounted after it has closed, and after the component that called `useModal()` is gone. Call `destroy()` when it is no longer needed. */
  keepMounted?: boolean | undefined
}

export type UseModalOptions<C extends ModalComponent = typeof FinalModal> = CreateModalOptions<C> & {
  /** Open right away. */
  defaultOpen?: boolean | undefined
}

export interface CreateModalReturn<C extends ModalComponent = typeof FinalModal> {
  /** Resolves once it has opened, or with why it did not. The props given here go over the ones in the options until the next `open()`. */
  open: (props?: Partial<ModalComponentProps<C>>) => Promise<ModalOpenResult>
  /** Resolves once it has closed, or with why it did not. */
  close: () => Promise<ModalCloseResult>
  /** Takes it away at once, without its transition and its events. It can be opened again. */
  destroy: () => void
  /** Where it is right now. Nothing renders again when it changes: that takes `useModal()`. */
  readonly status: ModalStatus
}

/**
 * The functions stay the same, and the object is a new one whenever `status` changes. In an effect, use a function of it:
 * ```tsx
 * const { open } = useModal({ component: ErrorAlert })
 * useEffect(() => { if (error) open({ error }) }, [error, open])
 * ```
 */
export interface UseModalReturn<C extends ModalComponent = typeof FinalModal> extends Omit<CreateModalReturn<C>, 'status'> {
  readonly status: ModalStatus
}

interface LooseOptions {
  component?: ModalComponent
  props?: Record<string, unknown>
  keepMounted?: boolean
  defaultOpen?: boolean
}

function create(modals: AppModals, { component = FinalModal, props = {}, keepMounted = false }: LooseOptions) {
  const content: Store<Content> = createStore({ component, props, opened: {} })
  const handle = modals.createHandle(content, { keepAlive: keepMounted })
  const { close, destroy } = handle
  return {
    handle,
    content,
    methods: {
      open(opened: object = {}) {
        /** `onClick={modal.open}` gives it the event. */
        const isEvent = 'nativeEvent' in opened || opened instanceof Event
        content.set({ opened: isEvent ? {} : { ...opened } })
        return handle.open()
      },
      close,
      destroy,
    },
  }
}

/** Creates a modal to open from code, in a component. While it is open, it renders with the props of the latest render. */
export function useModal<C extends ModalComponent = typeof FinalModal>(...[options]: Arguments<C, UseModalOptions<C>>): UseModalReturn<C> {
  const { component = FinalModal, props = {}, keepMounted, defaultOpen }: LooseOptions = options ?? {}
  const modals = useContext(ModalsContext)
  const [{ handle, content, methods }] = useState(() => create(modals, { component, props, keepMounted }))
  const { status } = useSource(handle)

  useIsomorphicLayoutEffect(() => {
    const current = content.get()
    const { open, status } = handle.get()
    /** One written inline is another component each time, which would mount an open modal again with every render. */
    const next = open || status !== 'closed' ? current.component : component
    if (current.component !== next || !isSame(current.props, props))
      content.set({ component: next, props })
  })
  /** An `<Activity>` that hides the page takes the modal along, and brings it back when it was open. */
  const opens = useRef(defaultOpen)
  useStay(() => {
    if (opens.current)
      handle.start()
  }, () => {
    opens.current = !keepMounted && handle.get().open
    if (!keepMounted)
      handle.destroy()
  })

  return useMemo(() => ({ ...methods, status }), [methods, status])
}

/** Creates a modal to open from code outside of a component, such as in a module that several components import. It takes a `ModalsContainer` outside of every `ModalsProvider` to render it. */
export function createModal<C extends ModalComponent = typeof FinalModal>(...[options]: Arguments<C, CreateModalOptions<C>>): CreateModalReturn<C> {
  const { handle, methods } = create(pageModals, options ?? {})
  return {
    ...methods,
    get status() {
      return handle.get().status
    },
  }
}

function isSame(one: Record<string, unknown>, other: Record<string, unknown>) {
  const names = Object.keys(one)
  return names.length === Object.keys(other).length && names.every(name => name in other && Object.is(one[name], other[name]))
}
