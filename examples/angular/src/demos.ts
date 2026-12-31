import type { Type } from '@angular/core'

/** The entry of each example, by its name in the address. */
export const demos: Record<string, () => Promise<{ Demo: Type<unknown> }>> = {
  'confirm-modal': () => import('./basics/confirm-modal/demo'),
  'use-modal': () => import('./basics/use-modal/demo'),
  'open-state': () => import('./basics/open-state/demo'),
  'modal-id': () => import('./basics/modal-id/demo'),
  'modal-await-confirm': () => import('./basics/modal-await-confirm/demo'),
  'modal-login-form': () => import('./basics/modal-login-form/demo'),
  'modal-long-scroll': () => import('./basics/modal-long-scroll/demo'),
  'modal-fullscreen': () => import('./basics/modal-fullscreen/demo'),
  'modal-bottom': () => import('./basics/modal-bottom/demo'),
  'modal-nested': () => import('./basics/modal-nested/demo'),
  'modal-keep-alive': () => import('./basics/modal-keep-alive/demo'),
  'modal-drag-resize': () => import('./basics/modal-drag-resize/demo'),
  'native-dialog': () => import('./basics/native-dialog/demo'),
  'modal-in-dialog': () => import('./basics/modal-in-dialog/demo'),
  'playground': () => import('./basics/playground/demo'),
  'booking-form': () => import('./use-cases/booking-form/demo'),
  'responsive-modal': () => import('./use-cases/responsive-modal/demo'),
  'command-palette': () => import('./use-cases/command-palette/demo'),
  'checkout': () => import('./use-cases/checkout/demo'),
}
