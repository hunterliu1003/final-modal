import type { Fixture } from '../../../shared/fixture'
import { createContext, useContext, useSyncExternalStore } from 'react'

export const FixtureContext = createContext<Fixture>(undefined!)

export function useFixtureState(fixture: Fixture) {
  return useSyncExternalStore(fixture.subscribe, fixture.get, fixture.get)
}

export function useFixture() {
  const fixture = useContext(FixtureContext)
  return { fixture, state: useFixtureState(fixture) }
}
