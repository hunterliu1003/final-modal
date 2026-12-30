import type { Accessor } from 'solid-js'
import type { Fixture, State } from '../../../shared/fixture'
import { createContext, useContext } from 'solid-js'

export const FixtureContext = createContext<{ fixture: Fixture, state: Accessor<State> }>()

export function useFixture() {
  return useContext(FixtureContext)
}
