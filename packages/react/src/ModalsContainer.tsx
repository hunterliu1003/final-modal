import type { ReactNode } from 'react'
import type { AppModalEntry, AppModals } from './modals'
import { createModals } from '@final-modal/core'
import { Component, Suspense, useContext, useState } from 'react'
import { isServer, useSource, useStay } from './hooks'
import { EntryContext, ModalsContext } from './modals'

/** Renders the modals that `useModal()` and `createModal()` open: put one at the root of the app. Of several, the first one does. */
export function ModalsContainer() {
  const modals = useContext(ModalsContext)
  const { subscribe } = modals
  const entries = useSource({ get: () => modals.get().entries, subscribe })
  const container = useSource({ get: () => modals.get().container, subscribe })
  const [self] = useState<{ remove?: () => void }>({})
  useStay(() => {
    self.remove = modals.addContainer(self)
  }, () => self.remove?.())

  /** Never `null`: Astro only takes a component for one of React when it renders an element. */
  return (
    <>
      {container === self && entries.map(entry => (
        <EntryBoundary key={entry.key} entry={entry}>
          <Suspense fallback={null}>
            <Entry entry={entry} />
          </Suspense>
        </EntryBoundary>
      ))}
    </>
  )
}

function Entry({ entry }: { entry: AppModalEntry }) {
  const { component: Content, props, opened } = useSource(entry.content)
  return (
    <EntryContext.Provider value={entry}>
      <Content {...props} {...opened} />
    </EntryContext.Provider>
  )
}

/** Without it, a modal whose content throws would take the whole page along. */
class EntryBoundary extends Component<{ entry: AppModalEntry, children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    this.props.entry.handle.destroy()
    if (typeof reportError === 'function')
      reportError(error)
    else
      console.error(error)
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

/**
 * Keeps the modals opened below it apart from those of the rest of the app, and renders them where they get the context around it.
 * A modal of `createModal()` belongs to the page: only a `ModalsContainer` outside of every provider renders it.
 */
export function ModalsProvider({ children }: { children?: ReactNode }) {
  const [modals] = useState<AppModals>(() => createModals({ server: isServer }))
  return (
    <ModalsContext.Provider value={modals}>
      {children}
      <ModalsContainer />
    </ModalsContext.Provider>
  )
}
