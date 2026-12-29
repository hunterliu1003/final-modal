import type { ModalHandle } from './handle'
import type { LifecycleState } from './lifecycle'
import type { ModalRegistry } from './modal'
import type { ModalStack } from './page'
import type { ModalCloseResult, ModalId, ModalOpenResult, ModalToggle } from './types'
import { trackPresses } from './focus'
import { createModalHandle } from './handle'
import { createStack, getPage } from './page'
import { createStore } from './store'
import { removeFrom } from './utils'

/** A modal of the app, as whoever did not render it sees it. */
export interface ModalInstance {
  id: () => ModalId | undefined
  get: () => Readonly<LifecycleState>
  toggle: ModalToggle
}

/** A modal opened from code, for a container to render. `content` is what it renders, in the terms of the framework. */
export interface ModalEntry<Content> {
  key: number
  handle: ModalHandle
  /** Whether its modal stays in the DOM once it has closed. */
  keepAlive: boolean
  content: Content
}

export interface ModalsState<Content> {
  /** The open modals, in the order they opened. */
  opened: readonly ModalInstance[]
  entries: readonly ModalEntry<Content>[]
  /** The container that renders the entries: only the first of several. */
  container: object | undefined
}

/** The modals of one app. On a server, of one request. */
export interface Modals<Content = unknown> {
  get: () => Readonly<ModalsState<Content>>
  subscribe: (listener: () => void) => () => void
  stack: ModalStack
  server: boolean
  /** Makes a modal known by its id. Gives back how to forget it. */
  add: (modal: ModalInstance) => () => void
  /** After its id changed: `opened` becomes a new list, for whoever reads ids from it. */
  renamed: (modal: ModalInstance) => void
  /** Keeps `opened`, for the `registry` of a modal. */
  registryOf: (modal: ModalInstance) => ModalRegistry
  addContainer: (container: object) => () => void
  /** A modal that its container renders once it opens. */
  createHandle: (content: Content, options: { keepAlive: boolean }) => ModalHandle
  /** Gives `undefined` when no modal has that id. */
  toggle: ModalsToggle
  open: (id: ModalId) => Promise<ModalOpenResult> | undefined
  close: (id: ModalId) => Promise<ModalCloseResult> | undefined
  closeAll: () => Promise<PromiseSettledResult<ModalCloseResult>[]>
}

export interface ModalsToggle {
  (id: ModalId, show: true): Promise<ModalOpenResult> | undefined
  (id: ModalId, show: false): Promise<ModalCloseResult> | undefined
  (id: ModalId, show?: boolean): Promise<ModalOpenResult | ModalCloseResult> | undefined
}

export interface ModalsConfig {
  /** Created while a server renders. */
  server?: boolean
  /** Used by the whole page. On a server that is every request, so nothing opens there. */
  shared?: boolean
}

export function createModals<Content>({ server = false, shared = false }: ModalsConfig = {}): Modals<Content> {
  if (!server)
    trackPresses()
  const store = createStore<ModalsState<Content>>({ opened: [], entries: [], container: undefined })
  const modals: ModalInstance[] = []
  const containers: object[] = []
  let keys = 0

  /** Without an id it finds none, not the first modal that has none either. */
  const toggle = ((id: ModalId, show?: boolean) => modals.find(modal => id !== undefined && modal.id() === id)?.toggle(show)) as ModalsToggle

  function without<T>(list: readonly T[], item: T) {
    return list.includes(item) ? list.filter(other => other !== item) : list
  }

  return {
    get: store.get,
    subscribe: store.subscribe,
    stack: server ? createStack() : getPage().stack,
    server,
    add(modal) {
      modals.push(modal)
      return () => {
        removeFrom(modals, modal)
        store.set({ opened: without(store.get().opened, modal) })
      }
    },
    renamed(modal) {
      const { opened } = store.get()
      if (opened.includes(modal))
        store.set({ opened: [...opened] })
    },
    registryOf: modal => ({
      opened: () => store.set({ opened: [...without(store.get().opened, modal), modal] }),
      leaving: () => {},
      closed: () => store.set({ opened: without(store.get().opened, modal) }),
    }),
    addContainer(container) {
      containers.push(container)
      store.set({ container: containers[0] })
      return () => {
        removeFrom(containers, container)
        store.set({ container: containers[0] })
      }
    },
    createHandle(content, { keepAlive }) {
      const handle = createModalHandle({
        keepAlive: () => keepAlive,
        server,
        attach() {
          if (server && shared)
            return false
          const { entries } = store.get()
          if (!entries.includes(entry))
            store.set({ entries: [...entries, entry] })
          return true
        },
        detach: () => store.set({ entries: without(store.get().entries, entry) }),
      })
      const entry: ModalEntry<Content> = { key: keys++, handle, keepAlive, content }
      return handle
    },
    toggle,
    open: id => toggle(id, true),
    close: id => toggle(id, false),
    /** A handler that throws rejects its own modal, and the others still close. */
    closeAll: () => Promise.allSettled(store.get().opened.map(async modal => modal.toggle(false))),
  }
}
