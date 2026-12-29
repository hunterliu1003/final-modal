import type { ModalCloseResult, ModalId, Modals, ModalsToggle } from '@final-modal/core'
import { isPlatformServer } from '@angular/common'
import { computed, inject, Injectable, InjectionToken, PLATFORM_ID, signal } from '@angular/core'
import { createModals } from '@final-modal/core'

/** One for each application, so for each request on a server. */
export const MODALS = new InjectionToken<Modals>('MODALS', {
  factory: () => createModals({ server: isPlatformServer(inject(PLATFORM_ID)) }),
})

interface Source<T> {
  get: () => T
  subscribe: (listener: () => void) => () => void
}

/** The state of something from core as a signal. */
export function toState<T>({ get, subscribe }: Source<T>) {
  const state = signal(get())
  subscribe(() => state.set(get()))
  return state.asReadonly()
}

/** The modals of the app: `inject(FinalModals)` opens and closes them by their `modalId`, from anywhere. */
@Injectable({ providedIn: 'root' })
export class FinalModals {
  private readonly modals = inject(MODALS)
  private readonly state = toState(this.modals)

  /** Open, close or toggle the modal with that `modalId`. Gives `undefined` when there is none. */
  readonly open: Modals['open'] = this.modals.open
  readonly close: Modals['close'] = this.modals.close
  readonly toggle: ModalsToggle = this.modals.toggle
  readonly closeAll: () => Promise<PromiseSettledResult<ModalCloseResult>[]> = this.modals.closeAll
  /** The `modalId` of each open modal, in the order they opened. */
  readonly opened = computed<readonly (ModalId | undefined)[]>(() => this.state().opened.map(modal => modal.id()))
}
