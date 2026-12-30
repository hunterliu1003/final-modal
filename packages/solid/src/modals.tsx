import type { ModalCloseResult, ModalEntry, ModalParent, Modals, ModalStatus, ModalsToggle, OpenModal } from '@final-modal/core'
import type { JSX } from '@solidjs/web'
import type { Accessor, Component } from 'solid-js'
import { createModals } from '@final-modal/core'
import { isServer } from '@solidjs/web'
import { createContext, createMemo, getOwner, isHydrating, Loading, onSettled, untrack, useContext } from 'solid-js'
import { createSource } from './rendering'

/** What a modal opened from code renders. */
export interface Content {
  component: Component<any>
  props: object | (() => object)
  /** Given to `open()`, over the others. */
  opened: Accessor<object>
}

export type AppModals = Modals<Content>
export type AppModalEntry = ModalEntry<Content>

const pageModals: AppModals = createModals({ server: isServer, shared: true })

export const ModalsContext = createContext(pageModals)

/** The modal opened from code that is being rendered: it opens every modal inside that has no `open` and is not in another one. */
export const EntryContext = createContext<AppModalEntry | null>(null)

/** The modal that the component is declared in, which has to open first. */
export const ParentContext = createContext<ModalParent | null>(null)

/** Those of the page outside of a component, where there is no context. */
export function useAppModals() {
  return getOwner() ? useContext(ModalsContext) : pageModals
}

export interface UseModalsReturn {
  /** Open, close or toggle the modal with that `modalId`. Gives `undefined` when there is none. */
  open: Modals['open']
  close: Modals['close']
  toggle: ModalsToggle
  closeAll: () => Promise<PromiseSettledResult<ModalCloseResult>[]>
  /** The open modals, in the order they opened. One that leaves is `closing` until it has closed. */
  opened: Accessor<readonly OpenModal[]>
}

function createOpened(modals: AppModals): Accessor<readonly OpenModal[]> {
  /** Empty on a server: a part of the page can hydrate long after others, once a modal has opened. */
  const hydrating = isServer || isHydrating()
  let update!: () => void
  const opened = createSource({
    name: 'opened',
    get: () => modals.get().opened,
    subscribe(listener) {
      update = listener
      return modals.subscribe(listener)
    },
  }, hydrating ? () => [] : undefined)
  /** Also on a server, where it only counts for the hydration keys. */
  if (hydrating)
    onSettled(() => update())
  return opened
}

let openedOfPage: Accessor<readonly OpenModal[]> | undefined

/**
 * The modals of the app, or of the closest `ModalsProvider`. Works outside of components as well, such as in a module or in an
 * event handler: there it is the modals outside of every `ModalsProvider`.
 */
export function useModals(): UseModalsReturn {
  const modals = useAppModals()
  /** Outside of a component, nothing would ever end what each call subscribes to. */
  const opened = getOwner() ? createOpened(modals) : openedOfPage ??= createOpened(modals)
  const { open, close, toggle, closeAll } = modals
  return { open, close, toggle, closeAll, opened }
}

/** What the content of a modal gets from the modal it is in. */
export interface ModalContextValue {
  /** Gives nothing to wait for: `onClosed` tells when it has closed. */
  close: () => void
  status: Accessor<ModalStatus>
}

const ModalContext = createContext<ModalContextValue | null>(null)

/** The modal that the component is in. */
export function useModalContext(): ModalContextValue {
  const modal = useContext(ModalContext)
  if (!modal)
    throw new Error('[Final Modal]: useModalContext() was called in a component that is not inside a modal.')
  return modal
}

/** The content of a modal, or a function that gets its `close` and `status`. */
export type ModalChildren = JSX.Element | ((modal: ModalContextValue) => JSX.Element)

export interface ModalContextProviderProps {
  modal: ModalContextValue
  children?: ModalChildren
}

interface Frame {
  guard: (render: () => JSX.Element) => JSX.Element
  marker: Accessor<Node | undefined>
}

/** What tells a modal of the app that its content throws, or is hidden together with the part of the page it is in. */
export const frames = new WeakMap<ModalContextValue, Frame>()

/**
 * Around the content of a modal of your own, for `useModalContext()`. Without it, a `useModal()` that opens your modal opens
 * those inside it as well, and an open one covers the page when its content throws, or while the part it is in is hidden.
 */
export function ModalContextProvider(props: ModalContextProviderProps): JSX.Element {
  const frame = frames.get(untrack(() => props.modal))
  const content = () => (
    <EntryContext value={null}>
      <ModalContext value={props.modal}>
        <Children {...props} />
      </ModalContext>
    </EntryContext>
  )
  return frame
    ? (
        <>
          {frame.guard(content)}
          {frame.marker()}
        </>
      )
    : content()
}

/**
 * Content that loads would otherwise hold back the modal, and the page around it. What a server renders loads together with
 * the page: in a `<Loading>` of its own, Solid shows a text twice when it arrives late.
 */
export function ModalContent(props: ModalContextProviderProps): JSX.Element {
  return isServer || isHydrating()
    ? <ModalContextProvider {...props} />
    : <Loading><ModalContextProvider {...props} /></Loading>
}

function Children(props: ModalContextProviderProps) {
  /** Read apart from the call: props that change together would otherwise create the content again, with the same function. */
  const children = createMemo(() => props.children)
  function content() {
    const given = children()
    /** Solid itself calls a function without parameters. */
    return typeof given === 'function' && given.length > 0 ? untrack(() => given(props.modal)) : given as JSX.Element
  }
  return <>{content()}</>
}
