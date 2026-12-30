import type { ModalCloseResult, ModalEntry, ModalParent, Modals, ModalStatus, ModalsToggle, OpenModal } from '@final-modal/core'
import type { Component, Snippet } from 'svelte'
import { createModals } from '@final-modal/core'
import { BROWSER } from 'esm-env'
import { getContext, hasContext, onMount, setContext } from 'svelte'
import { createSubscriber } from 'svelte/reactivity'

/** What a modal opened from code renders. */
export interface Content {
  component: Component<any>
  props: () => object
  /** Given to `open()`, over the others. */
  opened: () => object
}

export type AppModals = Modals<Content>
export type AppModalEntry = ModalEntry<Content>

export const pageModals: AppModals = createModals({ server: !BROWSER, shared: true })

function createContext<T>() {
  const key = Symbol('final-modal')
  return [() => getContext<T | undefined>(key), (value: T) => setContext(key, value)] as const
}

/** Of an id that a server gave a component, also while it is the server that renders. */
export function isFromServer(uid: string) {
  return /s\d+$/.test(uid)
}

interface Provider {
  modals: AppModals
  /** What it renders has to be the same as on the server. */
  hydrating: boolean
}

const [getProvider, setProvider] = createContext<Provider>()

/** For what is inside the component. */
export function provideModals(provider: Provider) {
  setProvider(provider)
  onMount(() => {
    provider.hydrating = false
  })
}

/**
 * Svelte may create a component and never mount it, in a fork or when hydration fails, and then nothing undoes the change.
 * Only a provider that is hydrated cannot wait. It is lost together with what is in it.
 */
export function onceMounted(change: () => void | (() => void)) {
  if (!getProvider()?.hydrating) {
    onMount(change)
    return
  }
  const undo = change()
  onMount(() => undo)
}

/** The modal opened from code that is being rendered, for each modal in its component that is not inside another one. */
interface RenderedEntry {
  entry: AppModalEntry
  /** How many of those it opens now. */
  modals?: number
}

export const [getRenderedEntry, setRenderedEntry] = createContext<RenderedEntry | undefined>()

/** The modal that the component is declared in: Svelte runs the effects of what is inside it first, and it has to open first. */
export const [getParent, setParent] = createContext<ModalParent>()

const [getModal, setModal] = createContext<ModalContextValue>()

/** Not in a module or an event handler, where Svelte has no context to give. */
export function isInComponent() {
  try {
    hasContext(pageModals)
    return true
  }
  catch {
    return false
  }
}

export function getModals(): AppModals {
  return (isInComponent() && getProvider()?.modals) || pageModals
}

interface Source<T> {
  get: () => T
  subscribe: (listener: () => void) => () => void
}

/**
 * Reads a store of core, or a part of it. What reads it in a template or an effect follows it.
 * With `await` in a component, Svelte holds back all changes of the same signal: a modal that loads would keep others from opening or closing.
 */
export function readable<T, Part = T>({ get, subscribe }: Source<T>, part: (state: T) => Part = state => state as T & Part) {
  const track = createSubscriber((update) => {
    let last = part(get())
    return subscribe(() => {
      const next = part(get())
      if (next === last)
        return
      last = next
      update()
    })
  })
  return () => {
    track()
    return part(get())
  }
}

/** Read `opened` from the object, and do not destructure it: it would not change any more. */
export interface UseModalsReturn {
  /** Open, close or toggle the modal with that `modalId`. Gives `undefined` when there is none. */
  open: Modals['open']
  close: Modals['close']
  toggle: ModalsToggle
  closeAll: () => Promise<PromiseSettledResult<ModalCloseResult>[]>
  /** The open modals, in the order they opened. One that leaves is `closing` until it has closed. */
  readonly opened: readonly OpenModal[]
}

/**
 * The modals of the app, or of the closest `ModalsProvider`. Also for code outside of a component, such as an event handler, a
 * module that logs out, or a script of an Astro page: there it controls the modals outside of every `ModalsProvider`.
 */
export function useModals(): UseModalsReturn {
  const modals = getModals()
  const opened = readable(modals, state => state.opened)
  const { open, close, toggle, closeAll } = modals
  return {
    open,
    close,
    toggle,
    closeAll,
    get opened() {
      return opened()
    },
  }
}

/** What the content of a modal gets from the modal it is in. */
export interface ModalContextValue {
  /** Gives nothing to wait for. `onClosed` tells when it has closed. */
  close: () => void
  readonly status: ModalStatus
}

/** The modal that the component is in. Read `status` from the object, and do not destructure it: it would not change any more. */
export function useModalContext(): ModalContextValue {
  const modal = getModal()
  if (!modal)
    throw new Error('[Final Modal]: useModalContext() was called in a component that is not inside a modal.')
  return modal
}

/** The content of a modal. */
export type ModalChildren = Snippet<[ModalContextValue]>

/** For what is inside the component. */
export function provideModal(modal: ModalContextValue) {
  setRenderedEntry(undefined)
  setModal(modal)
}
