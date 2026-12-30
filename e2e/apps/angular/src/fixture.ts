import type { Fixture } from '../../../shared/fixture'
import { inject, InjectionToken, signal } from '@angular/core'

export const FIXTURE = new InjectionToken<Fixture>('FIXTURE')

export const STATE = new InjectionToken('STATE', {
  factory: () => {
    const fixture = inject(FIXTURE)
    const state = signal(fixture.get())
    fixture.subscribe(() => state.set(fixture.get()))
    return state.asReadonly()
  },
})

/** Without a box, for the content to be laid out as in the other frameworks, which have no element for a component. */
export const HOST = { style: 'display: contents' }
