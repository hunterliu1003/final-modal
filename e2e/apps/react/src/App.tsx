import type { ActivityProps } from 'react'
import type { Fixture } from '../../../shared/fixture'
import { ModalsContainer } from '@final-modal/react'
import * as React from 'react'
import { FixtureContext, useFixture, useFixtureState } from './fixture'
import { NamedModal, PageModals } from './Modals'

const { Suspense, useState } = React
/** React before 19.2 and Preact hide a part of the page only while something in it loads again. */
const { Activity = Loading } = React

function Loading({ children }: ActivityProps) {
  return (
    <Suspense>
      <Data />
      {children}
    </Suspense>
  )
}

function Data() {
  const { fixture, state } = useFixture()
  if (state.hidden)
    throw new Promise<void>(resolve => fixture.subscribe(() => fixture.get().hidden || resolve()))
  return null
}

export function App({ fixture }: { fixture: Fixture }) {
  const { mounted, hidden, containers } = useFixtureState(fixture)
  const [clicks, setClicks] = useState(0)
  const { place, inside, hideable } = fixture.config

  return (
    <FixtureContext.Provider value={fixture}>
      <main>
        <button id="page-button" data-clicks={clicks} onClick={() => setClicks(clicks + 1)}>Page</button>
        <input id="page-input" />
        <button id="open-a" onClick={() => fixture.setShow('a', true)}>Open a</button>
        <button id="open-d" onClick={() => fixture.setShow('d', true)}>Open d</button>
        <button id="open-h" onClick={() => fixture.openHandle('h')}>Open h</button>
        {(['scroller', 'relative'] as const).map(name => (
          <div id={name} key={name}>
            {place === name && <NamedModal name="a" />}
            {place === name && !inside && <NamedModal name="b" />}
            <div className="filler" />
          </div>
        ))}
        {hideable && <Activity mode={hidden ? 'hidden' : 'visible'}><PageModals /></Activity>}
        {!hideable && mounted.page && <PageModals />}
        <div className="tall" />
      </main>
      {containers[0] && <ModalsContainer />}
      {containers[1] && <ModalsContainer />}
    </FixtureContext.Provider>
  )
}
