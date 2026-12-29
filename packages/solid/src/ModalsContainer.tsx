import type { JSX } from '@solidjs/web'
import type { ParentProps } from 'solid-js'
import type { AppModalEntry, AppModals } from './modals'
import { createModals } from '@final-modal/core'
import { isServer } from '@solidjs/web'
import { createMemo, Errored, For, Loading, merge, onSettled } from 'solid-js'
import { EntryContext, ModalsContext, useAppModals } from './modals'
import { createSource } from './rendering'

const nothing: readonly AppModalEntry[] = []

/** Renders the modals that `useModal()` opens: put one at the root of the app. Of several, the first one does. */
export function ModalsContainer(): JSX.Element {
  const modals = useAppModals()
  const self = {}
  const entries = createSource({
    name: 'entries',
    get() {
      const { container, entries } = modals.get()
      return container === self ? entries : nothing
    },
    subscribe: modals.subscribe,
  })
  onSettled(() => modals.addContainer(self))

  /** In an element of their own: Solid inserts what comes and goes beside a page only together with the next page, once that has loaded. */
  return (
    <div style={{ display: 'contents' }}>
      <For each={entries()}>
        {entry => (
          /** Without it, a modal whose content throws would take the whole page along. */
          <Errored
            fallback={(error) => {
              entry.handle.destroy()
              reportError(error())
              return null
            }}
          >
            <Loading>
              <Entry entry={entry} />
            </Loading>
          </Errored>
        )}
      </For>
    </div>
  )
}

function Entry(props: { entry: AppModalEntry }) {
  const { entry } = props
  const { component: Content, props: given, opened } = entry.content
  const merged = merge(typeof given === 'function' ? createMemo(given as () => object) : given, opened)
  return <EntryContext value={entry}><Content {...merged} /></EntryContext>
}

/**
 * Keeps the modals opened below it apart from those of the rest of the app, and renders them where they get the context around it.
 * A modal of a `useModal()` outside of a component belongs to the page: only a `ModalsContainer` outside of every provider renders it.
 */
export function ModalsProvider(props: ParentProps): JSX.Element {
  const modals: AppModals = createModals({ server: isServer })
  return (
    <ModalsContext value={modals}>
      {props.children}
      <ModalsContainer />
    </ModalsContext>
  )
}
