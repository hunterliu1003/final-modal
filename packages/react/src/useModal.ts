import type { ModalCloseResult, ModalOpenResult, ModalStatus, Store } from '@final-modal/core'
import type { ComponentProps, ComponentType } from 'react'
import type { AppModals, Content } from './modals'
import { createStore } from '@final-modal/core'
import { useContext, useMemo, useState } from 'react'
import { FinalModal } from './FinalModal'
import { useIsomorphicLayoutEffect, useSource, useStay } from './hooks'
import { ModalsContext, pageModals } from './modals'

export type ModalComponent = ComponentType<any>

type NoProps = Record<never, never>

/** Applied to each member of a union, so that props which depend on each other stay together. */
type OwnProps<Props> = Props extends unknown ? Omit<Props, 'open' | 'defaultOpen' | 'keepMounted'> : never
/** Without any props, `{}` would take everything. */
type SomeOf<Props> = Props extends unknown ? [keyof Props] extends [never] ? Record<string, never> : Partial<Props> : never
type Rest<Props, Given extends PropertyKey> = Props extends unknown ? Omit<Props, Given> & Partial<Props> : never
/** One that is given has its value: `undefined` for a required one is none. */
type Has<Props, Given extends PropertyKey> = Props extends unknown ? Pick<Props, Extract<keyof Props, Given>> : never

/** What to render the modal with. Whether it is open is up to `open()` and `close()`. */
export type ModalComponentProps<C extends ModalComponent> = OwnProps<ComponentProps<C>>

type PropName<C extends ModalComponent> = ModalComponentProps<C> extends infer Props ? Props extends unknown ? keyof Props : never : never

interface SharedOptions<C extends ModalComponent> {
  /** What to render: `FinalModal`, or a component that renders one modal, others only inside that one, or uses `useModalLifecycle()`. Another one is taken only while the modal is closed. */
  component?: C | undefined
  /** Keep it mounted after it has closed, and after the component that called `useModal()` is gone. Call `destroy()` when it is no longer needed. */
  keepMounted?: boolean | undefined
}

/** `Given` are the names of the props that the options have. */
export interface CreateModalOptions<C extends ModalComponent = typeof FinalModal, Given extends PropName<C> = PropName<C>> extends SharedOptions<C> {
  /** Those that are the same each time. `open()` takes the others. */
  props?: { [Name in Given]?: unknown } & SomeOf<ModalComponentProps<C>> & Has<ModalComponentProps<C>, NoInfer<Given>> | undefined
}

export interface UseModalOptions<C extends ModalComponent = typeof FinalModal, Given extends PropName<C> = PropName<C>> extends CreateModalOptions<C, Given> {
  /** Open right away. */
  defaultOpen?: (NoProps extends Rest<ModalComponentProps<C>, Given> ? boolean : false) | undefined
}

type OpenArguments<Props> = NoProps extends Props ? [props?: Props] : [props: Props]

export interface CreateModalReturn<C extends ModalComponent = typeof FinalModal, Given extends PropName<C> = PropName<C>> {
  /** Resolves once it has opened, or with why it did not. The props given here go over the ones in the options until the next `open()`. */
  open: (...[props]: OpenArguments<Rest<ModalComponentProps<C>, Given>>) => Promise<ModalOpenResult>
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
export interface UseModalReturn<C extends ModalComponent = typeof FinalModal, Given extends PropName<C> = PropName<C>> extends Omit<CreateModalReturn<C, Given>, 'status'> {
  readonly status: ModalStatus
}

interface LooseOptions {
  component?: ModalComponent
  props?: Record<string, unknown>
  keepMounted?: boolean
  defaultOpen?: boolean
}

function create(modals: AppModals, { component = FinalModal, props = {}, keepMounted = false, defaultOpen = false }: LooseOptions) {
  const content: Store<Content> = createStore({ component, props, opened: {} })
  const handle = modals.createHandle(content, { keepAlive: keepMounted })
  let opensOnEnter = defaultOpen
  return {
    handle,
    content,
    methods: {
      open(opened: object = {}) {
        opensOnEnter = false
        /** `onClick={modal.open}` gives it the event. */
        const isEvent = 'nativeEvent' in opened || opened instanceof Event
        content.set({ opened: isEvent ? {} : { ...opened } })
        return handle.open()
      },
      close() {
        opensOnEnter = false
        return handle.close()
      },
      destroy() {
        opensOnEnter = false
        handle.destroy()
      },
    },
    enter() {
      if (opensOnEnter)
        handle.start()
      opensOnEnter = false
    },
    /** An `<Activity>` that hides the page takes the modal along, and brings it back when it was open, unless it is closed meanwhile. */
    leave() {
      opensOnEnter = handle.get().open
      handle.destroy()
    },
  }
}

/** Creates a modal to open from code, in a component. While it is open, it renders with the props of the latest render. */
export function useModal<C extends ModalComponent = typeof FinalModal, Given extends PropName<C> = never>(options: UseModalOptions<C, Given> = {}): UseModalReturn<C, NoInfer<Given>> {
  const { component = FinalModal, props = {}, keepMounted, defaultOpen }: LooseOptions = options
  const modals = useContext(ModalsContext)
  const [{ handle, content, methods, enter, leave }] = useState(() => create(modals, { component, props, keepMounted, defaultOpen }))
  const { status } = useSource(handle)

  useIsomorphicLayoutEffect(() => {
    const current = content.get()
    const { open, status } = handle.get()
    /** One written inline is another component each time, which would mount an open modal again with every render. */
    const next = open || status !== 'closed' ? current.component : component
    if (current.component !== next || !isSame(current.props, props))
      content.set({ component: next, props })
  })
  useStay(enter, () => keepMounted || leave())

  return useMemo(() => ({ ...methods, status }), [methods, status])
}

/** Creates a modal to open from code outside of a component, such as in a module that several components import. It takes a `ModalsContainer` outside of every `ModalsProvider` to render it. */
export function createModal<C extends ModalComponent = typeof FinalModal, Given extends PropName<C> = never>(options: CreateModalOptions<C, Given> = {}): CreateModalReturn<C, NoInfer<Given>> {
  const { handle, methods } = create(pageModals, options)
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
