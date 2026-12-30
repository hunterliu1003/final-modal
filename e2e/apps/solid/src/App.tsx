import type { Fixture, State } from '../../../shared/fixture'
import { ModalsContainer } from '@final-modal/solid'
import { createMemo, createSignal, For, Loading, onCleanup, Show } from 'solid-js'
import { FixtureContext } from './fixture'
import { NamedModal, PageModals } from './Modals'

export function App({ fixture }: { fixture: Fixture }) {
  const [state, setState] = createSignal<State>(fixture.get(), { ownedWrite: true })
  const [clicks, setClicks] = createSignal(0)
  const { place, inside, hideable } = fixture.config
  /** What a `<Loading on>` waits for is out of the page with its state. */
  const shown = createMemo(() => state().hidden ? new Promise<undefined>(() => {}) : undefined)
  onCleanup(fixture.subscribe(() => setState(fixture.get)))

  return (
    <FixtureContext value={{ fixture, state }}>
      <main>
        <button id="page-button" data-clicks={clicks()} onClick={() => setClicks(clicks() + 1)}>Page</button>
        <input id="page-input" />
        <button id="open-a" onClick={() => fixture.setShow('a', true)}>Open a</button>
        <button id="open-d" onClick={() => fixture.setShow('d', true)}>Open d</button>
        <button id="open-h" onClick={() => fixture.openHandle('h')}>Open h</button>
        <For each={['scroller', 'relative'] as const}>
          {name => (
            <div id={name}>
              <Show when={place === name}><NamedModal name="a" /></Show>
              <Show when={place === name && !inside}><NamedModal name="b" /></Show>
              <div class="filler" />
            </div>
          )}
        </For>
        <Show when={state().mounted.page}>
          <Show when={hideable} fallback={<PageModals />}>
            <Loading on={state().hidden}>
              {shown()}
              <PageModals />
            </Loading>
          </Show>
        </Show>
        <div class="tall" />
      </main>
      <Show when={state().containers[0]}><ModalsContainer /></Show>
      <Show when={state().containers[1]}><ModalsContainer /></Show>
    </FixtureContext>
  )
}
