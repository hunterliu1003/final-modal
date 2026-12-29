import type { ModalState } from './modal'
import type { ModalOptions } from './types'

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
    display?: 'none'
    visibility?: 'hidden'
    transform?: string
    zIndex?: number
  }
}

/** What a framework without a `<Transition>` renders on the elements of a modal, besides what the user passed. */
export interface ModalView {
  /** False when the modal is not to be rendered at all. */
  mounted: boolean
  root: ElementView
  overlay: ElementView
  content: ElementView
}

export function getModalView(state: Readonly<ModalState>, options: ViewOptions): ModalView {
  const { visible, leaving, layers, index, swiping, swipeOffset, status } = state
  const { keepMounted = false, background, swipeToClose = 'none' } = options
  const interactive = background === 'interactive'
  const hidden: ElementView['style'] = keepMounted === 'visibility' ? { visibility: 'hidden' } : { display: 'none' }
  const axis = swipeToClose === 'up' || swipeToClose === 'down' ? 'Y' : 'X'

  return {
    mounted: visible || !!keepMounted,
    root: {
      class: join('vfm vfm--fixed vfm--inset', (interactive || leaving) && 'vfm--prevent-none'),
      style: visible ? zIndexOf(index, options) : hidden,
    },
    overlay: {
      class: join('vfm__overlay vfm--overlay vfm--absolute vfm--inset vfm--prevent-none', layers.overlay.classes),
      style: layers.overlay.shown ? {} : hidden,
    },
    content: {
      class: join(
        'vfm__content vfm--outline-none',
        interactive && !leaving && 'vfm--prevent-auto',
        /** Not while it opens or closes: its duration would count as the one of a transition. */
        swipeToClose !== 'none' && !swiping && status === 'opened' && 'vfm-bounce-back',
        layers.content.classes,
      ),
      style: {
        ...(layers.content.shown ? {} : hidden),
        ...(swipeToClose === 'none' ? {} : { transform: `translate${axis}(${-swipeOffset}px)` }),
      },
    },
  }
}

/** Without the property when there is no value, for the style of the user to apply. */
function zIndexOf(index: number, { zIndexFn = ({ index }) => 1000 + 2 * index }: ModalOptions): ElementView['style'] {
  const zIndex = zIndexFn({ index })
  return zIndex === undefined ? {} : { zIndex }
}

function join(...classes: (string | false)[]) {
  return classes.filter(Boolean).join(' ')
}
