import type { ModalState } from './modal'
import type { SwipeState } from './swipe'
import type { ModalOptions, SwipeDirection } from './types'

export interface ViewOptions extends ModalOptions {
  /**
   * Keep the closed modal in the DOM: hidden with `display`, or with `visibility`, which also keeps its layout.
   * @default false
   */
  keepMounted?: boolean | 'visibility' | undefined
}

export interface ElementView {
  class: string
  style: {
    'display'?: 'none'
    'visibility'?: 'hidden'
    'transform'?: string
    'transition'?: 'none'
    'zIndex'?: number
    '--vfm-swipe-offset'?: string
    '--vfm-swipe-progress'?: number
  }
}

/** What a framework without a `<Transition>` renders on the elements of a modal, besides what the user passed. */
export interface ModalView {
  /** False when the modal is not to be rendered at all. */
  mounted: boolean
  root: ElementView
  overlay: ElementView
  content: ElementView & {
    /** The content is a stop of the Tab key only when the focus starts on it. */
    tabindex: 0 | -1
  }
}

export function getModalView(state: Readonly<ModalState>, options: ViewOptions): ModalView {
  const { visible, leaving, layers, index } = state
  const { keepMounted = false, background, swipeToClose, focusTrap } = options
  const interactive = background === 'interactive'
  const hidden: ElementView['style'] = keepMounted === 'visibility' ? { visibility: 'hidden' } : { display: 'none' }
  const swipe = getSwipeView(state, swipeToClose)

  return {
    mounted: visible || !!keepMounted,
    root: {
      class: join('vfm vfm--fixed vfm--inset', (interactive || leaving) && 'vfm--prevent-none'),
      style: visible ? { ...zIndexOf(index, options), ...swipe.root } : hidden,
    },
    overlay: {
      class: join('vfm__overlay vfm--overlay vfm--absolute vfm--inset vfm--prevent-none', layers.overlay.classes),
      style: layers.overlay.shown ? {} : hidden,
    },
    content: {
      class: join(
        'vfm__content vfm--outline-none',
        interactive && !leaving && 'vfm--prevent-auto',
        swipe.content.class,
        layers.content.classes,
      ),
      style: { ...(layers.content.shown ? {} : hidden), ...swipe.content.style },
      tabindex: getContentTabindex(focusTrap),
    },
  }
}

export interface SwipeView {
  /** For the styles of the user, such as an overlay that fades with the finger. Only while the content is out of its place. */
  root: Pick<ElementView['style'], '--vfm-swipe-offset' | '--vfm-swipe-progress'>
  content: { class: string, style: Pick<ElementView['style'], 'transform' | 'transition'> }
}

export function getSwipeView({ swiping, swipeOffset, swipeProgress, status }: SwipeState & Pick<ModalState, 'status'>, direction: SwipeDirection = 'none'): SwipeView {
  if (direction === 'none')
    return { root: {}, content: { class: '', style: {} } }
  const isOpened = status === 'opened'
  return {
    root: swipeOffset ? { '--vfm-swipe-offset': `${swipeOffset}px`, '--vfm-swipe-progress': swipeProgress } : {},
    content: {
      class: isOpened && !swiping ? 'vfm-bounce-back' : '',
      style: {
        transform: `translate${direction === 'up' || direction === 'down' ? 'Y' : 'X'}(${swipeOffset}px)`,
        /** One of the app would keep it behind the finger, and slow down its way back. */
        ...(isOpened && (swiping || swipeOffset) ? { transition: 'none' } : {}),
      },
    },
  }
}

export function getContentTabindex(focusTrap: ModalOptions['focusTrap']): 0 | -1 {
  return focusTrap === false || focusTrap?.initialFocus !== undefined ? -1 : 0
}

/** Without the property when there is no value, for the style of the user to apply. */
function zIndexOf(index: number, { zIndexFn = ({ index }) => 1000 + 2 * index }: ModalOptions): ElementView['style'] {
  const zIndex = zIndexFn({ index })
  return zIndex === undefined ? {} : { zIndex }
}

function join(...classes: (string | false)[]) {
  return classes.filter(Boolean).join(' ')
}
