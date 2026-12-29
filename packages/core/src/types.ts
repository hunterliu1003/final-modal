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
  /**
   * Do not render an overlay.
   * @default false
   */
  hideOverlay?: boolean | undefined
  /**
   * Of the open modals with `auto`, only the topmost shows its overlay. One with `persist` always does.
   * @default 'auto'
   */
  overlayBehavior?: 'auto' | 'persist' | undefined
  /**
   * Close by a click outside the content.
   * @default true
   */
  clickToClose?: boolean | undefined
  /**
   * Close by Esc.
   * @default true
   */
  escToClose?: boolean | undefined
  /**
   * With `interactive`, clicks go through to the page behind the modal. For its keyboard and its scroll to work as well,
   * set `focusTrap` and `lockScroll` to `false`.
   * @default 'non-interactive'
   */
  background?: 'interactive' | 'non-interactive' | undefined
  /**
   * Options of focus-trap, or `false` for none.
   * @default {}
   */
  focusTrap?: false | FocusTrapOptions | undefined
  /**
   * Lock the scroll of the page while the modal is open.
   * @default true
   */
  lockScroll?: boolean | undefined
  /**
   * Keep the room of the scrollbar that a locked page loses.
   * @default true
   */
  reserveScrollBarGap?: boolean | undefined
  /**
   * The z-index of the modal at `index` of the open ones.
   * @default ({ index }) => 1000 + 2 * index
   */
  zIndexFn?: ((context: { index: number }) => number | undefined) | undefined
  /**
   * Close by swiping in this direction. It moves the content with `transform`: place that with flex, grid, `inset` or `translate`.
   * @default 'none'
   */
  swipeToClose?: SwipeDirection | undefined
  /**
   * How many pixels a swipe has to go before the content follows it.
   * @default 0
   */
  threshold?: number | undefined
  /**
   * Swipe from the banner only.
   * @default false
   */
  showSwipeBanner?: boolean | undefined
  /**
   * Keep mobile Safari from going back or forward by a swipe from the edge.
   * @default false
   */
  preventNavigationGestures?: boolean | undefined
}
