import type { DialogOptions, ModalId, ModalOptions, ModalTransition } from '@final-modal/core'

export interface FinalModalOptions extends ModalOptions {
  /** For `modals` to open and close it from elsewhere. Without one, that is its `id`. */
  modalId?: ModalId | undefined
  /** How the content enters and leaves: a CSS transition such as `vfm-fade`, or its options. Without one, it does so at once. */
  contentTransition?: ModalTransition | undefined
  /** How the overlay enters and leaves. */
  overlayTransition?: ModalTransition | undefined
  /**
   * Always open in the top layer, above everything else in the page, for example when a header covers the modal. Without it,
   * only when something would clip the modal.
   * @default false
   */
  topLayer?: boolean | undefined
}

export interface FinalDialogOptions extends DialogOptions {
  /** For `modals` to open and close it from elsewhere. Without one, that is its `id`. */
  modalId?: ModalId | undefined
}

/** An option is a property, and an attribute as well unless it takes a function. */
interface Definition {
  attribute?: string
  parse?: (value: string | null) => unknown
  initial?: unknown
}

export type Definitions<Options> = Record<keyof Options, Definition>

/** Vue, Svelte, Angular and Lit write "false" for an attribute that is false. */
export const isSet = (value: string | null) => value !== null && value !== 'false'

const on = (attribute: string): Definition => ({ attribute, parse: value => isSet(value) || undefined, initial: false })
const off = (attribute: string, initial: unknown = true): Definition => ({ attribute, parse: value => isSet(value) ? false : undefined, initial })
const text = (attribute: string, initial?: string): Definition => ({ attribute, parse: value => value ?? undefined, initial })
const number = (attribute: string, initial: number): Definition => ({ attribute, parse: value => value === null ? undefined : Number(value), initial })

export const modalOptions: Definitions<FinalModalOptions> = {
  hideOverlay: on('hide-overlay'),
  overlayBehavior: text('overlay-behavior', 'auto'),
  clickToClose: off('no-click-to-close'),
  escToClose: off('no-esc-to-close'),
  background: text('background', 'non-interactive'),
  focusTrap: off('no-focus-trap', {}),
  lockScroll: off('no-lock-scroll'),
  reserveScrollBarGap: off('no-reserve-scroll-bar-gap'),
  zIndexFn: {},
  swipeToClose: text('swipe-to-close', 'none'),
  threshold: number('threshold', 0),
  showSwipeBanner: on('show-swipe-banner'),
  preventNavigationGestures: on('prevent-navigation-gestures'),
  modalId: text('modal-id'),
  contentTransition: text('content-transition'),
  overlayTransition: text('overlay-transition'),
  topLayer: on('top-layer'),
}

export const dialogOptions: Definitions<FinalDialogOptions> = {
  modal: off('no-modal'),
  lockScroll: on('lock-scroll'),
  modalId: text('modal-id'),
}
