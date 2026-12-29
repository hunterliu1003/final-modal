import type { Options } from 'focus-trap'

/** An interface of its own, because generated declarations name the package of an interface: this one, and not focus-trap, which the platform packages do not depend on. */
export interface FocusTrapOptions extends Options {}

export type ModalId = number | string | symbol

/** Where a modal is: `opening` and `closing` last until its transitions have finished. */
export type ModalStatus = 'closed' | 'opening' | 'opened' | 'closing'

/** What opening a modal resolves with: `opened` once its enter transition has finished, otherwise why it did not get there. */
export type ModalOpenResult = 'opened' | 'already-opened' | 'stopped' | 'toggled-again' | 'destroyed' | 'skipped-on-server'

/** What closing a modal resolves with: `closed` once its leave transition has finished, otherwise why it did not get there. */
export type ModalCloseResult = 'closed' | 'already-closed' | 'stopped' | 'toggled-again' | 'destroyed'

/** Opens or closes a modal, or does the opposite of where it is heading without `show`. */
export interface ModalToggle {
  (show: true): Promise<ModalOpenResult>
  (show: false): Promise<ModalCloseResult>
  (show?: boolean): Promise<ModalOpenResult | ModalCloseResult>
}

/** What `beforeOpen` and `beforeClose` receive: `stop()` keeps the modal as it is. */
export interface StoppableEvent {
  stop: () => void
}

export type SwipeDirection = 'none' | 'up' | 'right' | 'down' | 'left'

/** How a modal behaves. Every platform package names its props after these. */
export interface ModalOptions {
  /** Do not render an overlay. */
  hideOverlay?: boolean
  /** With `auto`, only the topmost open modal of the page shows its overlay. */
  overlayBehavior?: 'auto' | 'persist'
  /** Close by a click on the overlay. */
  clickToClose?: boolean
  /** Close by Esc. */
  escToClose?: boolean
  /** Whether what is behind the modal can still be used. */
  background?: 'interactive' | 'non-interactive'
  /** Options of focus-trap, or `false` for none. */
  focusTrap?: false | FocusTrapOptions
  /** Lock the scroll of the page while the modal is open. */
  lockScroll?: boolean
  /** Keep the room of the scrollbar that a locked page loses. */
  reserveScrollBarGap?: boolean
  /** The z-index of the modal at `index` of the open ones. */
  zIndexFn?: (context: { index: number }) => number | undefined
  /** Close by swiping in this direction. */
  swipeToClose?: SwipeDirection
  /** How far a swipe has to go before the content follows it. */
  threshold?: number
  /** Swipe from the banner only. */
  showSwipeBanner?: boolean
  /** Keep mobile Safari from going back or forward by a swipe from the edge. */
  preventNavigationGestures?: boolean
}
