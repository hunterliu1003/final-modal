import type { ModalCloseResult, ModalEntry, ModalId, ModalInstance, ModalParent, Modals, ModalStatus, ModalsToggle, Store } from '@final-modal/core'
import type { ComponentType, ReactNode } from 'react'
import { createModals } from '@final-modal/core'
import { createContext, useContext, useMemo } from 'react'
import { isServer, useSource } from './hooks'

/** What a modal opened from code renders. */
export interface Content {
  component: ComponentType<any>
  props: Record<string, unknown>
  /** Given to `open()`, over the others. */
  opened: Record<string, unknown>
}

export type AppModals = Modals<Store<Content>>
export type AppModalEntry = ModalEntry<Store<Content>>

export const pageModals: AppModals = createModals({ server: isServer, shared: true })

export const ModalsContext = createContext(pageModals)

/** The modal opened from code that is being rendered: it opens every modal inside that has no `open` and is not in another one. */
export const EntryContext = createContext<AppModalEntry | undefined>(undefined)

/** The modal that the component is declared in: React runs the effects of what is inside it first, and it has to open first. */
export const ParentContext = createContext<ModalParent | undefined>(undefined)

/**
 * The functions stay the same, and the object is a new one whenever a modal opens or closes. In an effect, use a function of it.
 */
export interface UseModalsReturn {
  /** Open, close or toggle the modal with that `modalId`. Gives `undefined` when there is none. */
  open: Modals['open']
  close: Modals['close']
  toggle: ModalsToggle
  closeAll: () => Promise<PromiseSettledResult<ModalCloseResult>[]>
  /** The `modalId` of each open modal, in the order they opened. */
  opened: readonly (ModalId | undefined)[]
}

const nothingOpened: readonly ModalInstance[] = []

/** The modals of the app, or of the closest `ModalsProvider`. */
export function useModals(): UseModalsReturn {
  const modals = useContext(ModalsContext)
  /** Empty on a server: a part of the page can hydrate long after others, once a modal has opened. */
  const opened = useSource({ get: () => modals.get().opened, subscribe: modals.subscribe }, () => nothingOpened)
  return useMemo(() => {
    const { open, close, toggle, closeAll } = modals
    return { open, close, toggle, closeAll, opened: opened.map(modal => modal.id()) }
  }, [modals, opened])
}

/** `useModals()` outside of a component, such as in an interceptor that logs out: the modals outside of every `ModalsProvider`. */
export const modals: Readonly<UseModalsReturn> = {
  open: pageModals.open,
  close: pageModals.close,
  toggle: pageModals.toggle,
  closeAll: pageModals.closeAll,
  get opened() {
    return pageModals.get().opened.map(modal => modal.id())
  },
}

/** What the content of a modal gets from the modal it is in. */
export interface ModalContextValue {
  /** Gives nothing to wait for: a form action that waits for its modal to close would keep React from closing it. `onClosed` tells when it has. */
  close: () => void
  status: ModalStatus
}

export const ModalContext = createContext<ModalContextValue | undefined>(undefined)

/** The modal that the component is in. */
export function useModalContext(): ModalContextValue {
  const modal = useContext(ModalContext)
  if (!modal)
    throw new Error('[Final Modal]: useModalContext() was called in a component that is not inside a modal.')
  return modal
}

/** The content of a modal, or a function that gets its `close` and `status`. */
export type ModalChildren = ReactNode | ((modal: ModalContextValue) => ReactNode)

/** Around the content of a modal of your own, for `useModalContext()`. Without it, a `useModal()` that opens your modal opens those inside it as well. */
export function ModalContextProvider({ modal, children }: { modal: ModalContextValue, children?: ModalChildren }) {
  return (
    <EntryContext.Provider value={undefined}>
      <ModalContext.Provider value={modal}>
        {typeof children === 'function' ? children(modal) : children}
      </ModalContext.Provider>
    </EntryContext.Provider>
  )
}
