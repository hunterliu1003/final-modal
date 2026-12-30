import type { ModalHandle } from './handle'
import type { ModalInstance, ModalRegistry } from './lifecycle'
import type { ModalCloseResult, ModalId, ModalOpenResult, ModalStatus } from './types'
import { createModalHandle } from './handle'
import { createStack, getPage } from './page'
import { trackPresses } from './press'
import { createStore } from './store'
import { noop, removeFrom } from './utils'

/** A modal opened from code, for a container to render. `content` is what it renders, in the terms of the framework. */
export interface ModalEntry<Content> {
  key: number
  handle: ModalHandle
  /** Whether its modal stays in the DOM once it has closed. */
  keepAlive: boolean
  content: Content
}

/** One that leaves is still among the open ones, as `closing`. */
export interface OpenModal {
  modalId: ModalId | undefined
  status: ModalStatus
  close: () => Promise<ModalCloseResult>
}

export interface ModalsState<Content> {
  /** The open modals, in the order they opened. */
  opened: readonly OpenModal[]
  entries: readonly ModalEntry<Content>[]
  /** The container that renders the entries: only the first of several. */
  container: object | undefined
}

/** The modals of one app. On a server, of one request. Given to each modal, it hears of them. */
export interface Modals<Content = unknown> extends Partial<ModalRegistry> {
  get: () => Readonly<ModalsState<Content>>
  subscribe: (listener: () => void) => () => void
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
  /** Nothing unmounts on a server, so what each request puts into the one that all of them share would stay. */
  const idle = server && shared
  const store = createStore<ModalsState<Content>>({ opened: [], entries: [], container: undefined })
  const modals: ModalInstance[] = []
  let opened: ModalInstance[] = []
  const containers: object[] = []
  let keys = 0

  /** Without an id it finds none, not the first modal that has none either. */
  const toggle = ((id: ModalId, show?: boolean) => modals.find(modal => id !== undefined && modal.id() === id)?.toggle(show)) as ModalsToggle

  function setOpened(next: ModalInstance[]) {
    opened = next
    store.set({
      opened: next.map(modal => ({ modalId: modal.id(), status: modal.get().status, close: () => modal.toggle(false) })),
    })
  }

  function without(modal: ModalInstance) {
    return opened.filter(other => other !== modal)
  }

  const registry: Partial<ModalRegistry> = {
    stack: server ? createStack() : getPage().stack,
    add(modal) {
      modals.push(modal)
      return () => removeFrom(modals, modal)
    },
    changed(modal) {
      if (opened.includes(modal))
        setOpened(opened)
    },
    opened: modal => setOpened([...without(modal), modal]),
    closed(modal) {
      if (opened.includes(modal))
        setOpened(without(modal))
    },
  }

  return {
    get: store.get,
    subscribe: store.subscribe,
    server,
    ...(idle ? {} : registry),
    addContainer(container) {
      if (idle)
        return noop
      containers.push(container)
      store.set({ container: containers[0] })
      return () => {
        removeFrom(containers, container)
        store.set({ container: containers[0] })
      }
    },
    createHandle(content, { keepAlive }) {
      let entry: ModalEntry<Content> | undefined
      const handle = createModalHandle({
        keepAlive: () => keepAlive,
        server,
        attach() {
          if (idle)
            return false
          if (!entry) {
            /** With a key of its own each time: destroyed and opened in one go, a framework would keep the modal it has. */
            entry = { key: keys++, handle, keepAlive, content }
            store.set({ entries: [...store.get().entries, entry] })
          }
          return true
        },
        detach() {
          store.set({ entries: store.get().entries.filter(other => other !== entry) })
          entry = undefined
        },
      })
      return handle
    },
    toggle,
    open: id => toggle(id, true),
    close: id => toggle(id, false),
    /** A handler that throws rejects its own modal, and the others still close. */
    closeAll: () => Promise.allSettled(opened.map(async modal => modal.toggle(false))),
  }
}
