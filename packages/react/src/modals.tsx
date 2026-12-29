import type { ModalCloseResult, ModalEntry, ModalId, ModalInstance, Modals, ModalStatus, ModalsToggle, Store } from '@final-modal/core'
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

export interface UseModalsReturn {
  /** Open, close or toggle the modal with that `modalId`. Gives `undefined` when there is none. */
  open: Modals['open']
  close: Modals['close']
  toggle: ModalsToggle
  closeAll: () => Promise<PromiseSettledResult<ModalCloseResult>[]>
  /** The `modalId` of each open modal, in the order they opened. */
  opened: readonly (ModalId | undefined)[]
}

/** The modals of the app, or of the closest `ModalsProvider`. */
export function useModals(): UseModalsReturn {
  const modals = useContext(ModalsContext)
  const { opened } = useSource(modals)
  return useMemo(() => {
    const { open, close, toggle, closeAll } = modals
    return { open, close, toggle, closeAll, opened: opened.map((modal: ModalInstance) => modal.id()) }
  }, [modals, opened])
}

/** What the content of a modal gets from the modal it is in. */
export interface ModalContextValue {
  close: () => Promise<ModalCloseResult>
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
