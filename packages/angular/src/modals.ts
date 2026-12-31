import type { Provider } from '@angular/core'
import type { ModalCloseResult, Modals, ModalsToggle, OpenModal } from '@final-modal/core'
import { isPlatformServer } from '@angular/common'
import { computed, inject, Injectable, InjectionToken, PLATFORM_ID, signal } from '@angular/core'
import { createModals } from '@final-modal/core'

const createSet = () => createModals({ server: isPlatformServer(inject(PLATFORM_ID)) })

/** One for each application, so for each request on a server. */
export const MODALS = new InjectionToken<Modals>('MODALS', { factory: createSet })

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

/**
 * The modals of the app, to open and close by their `modalId`. `inject(FinalModals)` gives them to a component, a service, a
 * guard or an interceptor. Other code asks the application:
 * ```ts
 * bootstrapApplication(App, appConfig).then((app) => {
 *   window.addEventListener('logout', () => app.injector.get(FinalModals).closeAll())
 * })
 * ```
 */
@Injectable({ providedIn: 'root' })
export class FinalModals {
  private readonly modals = inject(MODALS)
  private readonly state = toState(this.modals)

  /** Open, close or toggle the modal with that `modalId`. Gives `undefined` when there is none. */
  readonly open: Modals['open'] = this.modals.open
  readonly close: Modals['close'] = this.modals.close
  readonly toggle: ModalsToggle = this.modals.toggle
  readonly closeAll: () => Promise<PromiseSettledResult<ModalCloseResult>[]> = this.modals.closeAll
  /** The open modals, in the order they opened. One that leaves is `closing` until it has closed. */
  readonly opened = computed<readonly OpenModal[]>(() => this.state().opened)
}

/**
 * Keeps the modals of a component or a route, and of all that is in it, apart from the others of the app: `inject(FinalModals)`
 * in there knows only those, and the one of the app does not know them.
 * @example
 * ```ts
 * @Component({
 *   selector: 'app-checkout',
 *   providers: [provideFinalModals()],
 *   template: `…`,
 * })
 * export class Checkout {}
 * ```
 */
export function provideFinalModals(): Provider[] {
  return [{ provide: MODALS, useFactory: createSet }, FinalModals]
}
