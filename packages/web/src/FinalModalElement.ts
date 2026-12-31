import type { ElementView, LayerState, ModalState, ModalView } from '@final-modal/core'
import type { Listens, ModalEventMap } from './ModalElement'
import type { FinalModalOptions } from './options'
import { contains, createModal, createTransitions, focusInside, getActiveElement, getModalView, isClipped, moveInto } from '@final-modal/core'
import { h, setClasses, setDefault } from './dom'
import { emit, ModalElement } from './ModalElement'
import { modalOptions } from './options'
import { modalStyles, sheetOf, write } from './styles'

export interface FinalModalEventMap extends ModalEventMap {
  /** A click outside the content while `clickToClose` is false. */
  clickoutside: CustomEvent<null>
}

// eslint-disable-next-line ts/no-unsafe-declaration-merging
export interface FinalModalElement extends FinalModalOptions {
  addEventListener: Listens<FinalModalElement, FinalModalEventMap>
  removeEventListener: Listens<FinalModalElement, FinalModalEventMap>
}

const ON_SCREEN: LayerState = { shown: true, classes: '' }
const UNSEEN = 'script, style, template, link'

/** A component that hands its own children on does it with a `<slot>`, which has no box. */
function boxOf(element: HTMLElement | null) {
  if (!(element instanceof HTMLSlotElement))
    return element ?? undefined
  return element.assignedElements({ flatten: true }).find(assigned => !assigned.matches(UNSEEN)) as HTMLElement | undefined
}

/**
 * A modal with the content that is written in it. The element fills the screen, and its first child is the box that moves.
 * Every option is a property. As an attribute it is written with dashes, and one that is on by default is turned off by `no-`.
 * A button with `commandfor` opens and closes it with the commands `--open`, `--close` and `--toggle`.
 *
 * @tag final-modal
 * @attr {boolean} open - Whether it is open.
 * @attr {string} modal-id - For `modals` to open and close it from elsewhere. Without one, that is its `id`.
 * @attr {string} content-transition - How the content enters and leaves: a CSS transition such as `vfm-fade`.
 * @attr {string} overlay-transition - How the overlay enters and leaves.
 * @attr {boolean} hide-overlay - Do not render an overlay.
 * @attr {"auto" | "persist"} overlay-behavior - With `auto`, only the topmost open modal of the page shows its overlay.
 * @attr {boolean} no-click-to-close - Do not close by a click outside the content, fire `clickoutside` instead.
 * @attr {boolean} no-esc-to-close - Do not close by Esc.
 * @attr {"interactive" | "non-interactive"} background - With `interactive`, clicks go through to the page behind the modal.
 * @attr {boolean} no-focus-trap - Let the focus leave the modal.
 * @attr {boolean} no-lock-scroll - Let the page behind the modal scroll.
 * @attr {boolean} no-reserve-scroll-bar-gap - Do not keep the room of the scrollbar that a locked page loses.
 * @attr {"none" | "up" | "right" | "down" | "left"} swipe-to-close - Close by swiping in this direction.
 * @attr {number} threshold - How many pixels a swipe has to go before the content follows it.
 * @attr {boolean} show-swipe-banner - Swipe from the banner only.
 * @attr {boolean} prevent-navigation-gestures - Keep mobile Safari from going back or forward by a swipe from the edge.
 * @attr {boolean} top-layer - Always open in the top layer, for example when a header covers the modal. Without it, only when something would clip the modal.
 * @fires {CustomEvent<null>} beforeopen - Before it opens. `preventDefault()` keeps it closed.
 * @fires {CustomEvent<null>} opened - Its enter transition has ended.
 * @fires {CustomEvent<null>} beforeclose - Before it closes. `preventDefault()` keeps it open.
 * @fires {CustomEvent<null>} closed - Its leave transition has ended.
 * @fires {CustomEvent<{ open: boolean }>} openchange - It opened or closed by itself, or a change was prevented.
 * @fires {CustomEvent<null>} clickoutside - A click outside the content with `no-click-to-close`.
 * @slot - The content.
 * @slot overlay - An overlay of your own.
 * @slot swipe-banner - What to swipe with `show-swipe-banner`, in place of a bar at each side. It may also be in the content.
 * @csspart overlay - The overlay.
 * @cssprop --vfm-swipe-offset - How far the content is swiped out of its place, such as `120px`. Only there while it is, for your own styles.
 * @cssprop --vfm-swipe-progress - The same from 0 to 1, where 1 is the whole size of the content: for an overlay that fades with the finger.
 */
// eslint-disable-next-line ts/no-unsafe-declaration-merging
export class FinalModalElement extends ModalElement<FinalModalOptions> {
  static {
    this.accept(modalOptions)
  }

  protected readonly probe = this
  protected readonly core = createModal({
    ...this.config(),
    events: {
      ...this.config().events,
      clickOutside: () => emit(this, 'clickoutside'),
      statusChange: status => status === 'opening' && queueMicrotask(() => this.#autofocus()),
    },
    options: () => this.options,
    transitions: createTransitions({
      content: () => this.options.contentTransition,
      overlay: () => this.options.overlayTransition,
    }),
    /** The last one is for WebKit, which does not lay an open modal out again when the one it is declared in goes into the top layer. */
    topLayer: root => this.options.topLayer || isClipped(root) || !!this.outer()?.matches(':popover-open'),
  })

  /** For what belongs to the page, the element itself and what is slotted: a sheet leaves nothing in their attributes. */
  #sheet!: CSSStyleSheet
  #rules = ''
  readonly #overlay = h('div', { 'aria-hidden': 'true' })
  readonly #overlaySlot = h('slot', { name: 'overlay' })
  readonly #contentSlot = h('slot')
  readonly #banner = h('div', {}, h('slot', { name: 'swipe-banner' }, h('div', { class: 'vfm-swipe-banner-back' }), h('div', { class: 'vfm-swipe-banner-forward' })))
  #box: HTMLElement | undefined
  #transform: string | undefined
  #answered = false
  /**
   * The content is the page's: a framework or a morph writes its classes anew, and more can come. Made with the element, so
   * that it hears of a change before focus-trap, which looks for the content to give it the focus.
   */
  readonly #changes = new MutationObserver(() => {
    if (this.#answered)
      return
    this.#answered = true
    this.#followPage()
    /** Once in a frame, or it would go on for ever with somebody who writes a class back whenever it changes. */
    requestAnimationFrame(() => {
      this.#answered = false
      this.#followPage()
    })
  })

  protected build(root: ShadowRoot) {
    root.append(this.#overlaySlot, this.#contentSlot)
    root.addEventListener('slotchange', () => this.#followPage())
  }

  protected sheets(document: Document) {
    this.#sheet = sheetOf(this.#rules, document)
    return [modalStyles(document), this.#sheet]
  }

  /** As a `<dialog>` does: the first one that can take it. */
  #autofocus(...others: HTMLElement[]) {
    for (const element of [...this.querySelectorAll<HTMLElement>('[autofocus]'), ...others]) {
      const focused = getActiveElement(this)
      if (focused !== this && contains(this, focused))
        return
      focusInside(this.#box ?? this, element)
    }
  }

  #followPage() {
    const { activeElement, body } = this.ownerDocument
    if (!this.isConnected)
      return
    /** The focus comes back when it got lost. Elsewhere in the page it can be on purpose, with `initialFocus: false`. */
    if (activeElement === body)
      this.update()
    else
      this.refresh()
  }

  protected render(waiting: boolean) {
    this.#changes.disconnect()
    if (this.isConnected)
      this.core.setElement('root', this)
    const state: ModalState = waiting
      ? { ...this.core.get(), visible: true, layers: { content: ON_SCREEN, overlay: ON_SCREEN } }
      : this.core.get()
    const { root, overlay, content } = getModalView(state, this.options)
    /** The focus starts at what is in it, as with `initialFocus`: nothing would show that Tab is at the box around it. */
    if ([...this.querySelectorAll('[autofocus]')].some(element => element.closest(this.localName) === this))
      content.tabindex = -1
    const focused = getActiveElement(this) as HTMLElement | null
    /** WebKit would leave the focus in what is hidden. */
    if (!state.visible && contains(this, focused))
      focused?.blur()

    if (this.opener) {
      this.open = state.open
      if (state.visible && this.isConnected)
        moveInto(state.coveringElement ?? this.opener.place, this)
    }
    const own = boxOf(this.querySelector(':scope > [slot="overlay"]'))
    const box = boxOf(this.querySelector(`:scope > :not([slot], ${UNSEEN})`))
    this.#renderHost(state, root.style, content.style)
    this.#renderOverlay(state.layers.overlay, overlay.class, own)
    this.#renderContent(state, content, box)
    if (!state.visible)
      return
    this.#changes.observe(this, { subtree: true, childList: true, attributeFilter: ['slot'] })
    for (const element of [own, box]) {
      if (element)
        this.#changes.observe(element, { attributeFilter: ['class', 'tabindex'] })
    }
  }

  #renderHost({ visible, leaving }: ModalState, { zIndex, '--vfm-swipe-offset': offset, '--vfm-swipe-progress': progress }: ElementView['style'], { transition }: ElementView['style']) {
    const interactive = this.options.background === 'interactive'
    setDefault(this, 'role', visible ? 'dialog' : undefined)
    setDefault(this, 'aria-modal', visible && !interactive ? 'true' : undefined)

    const rules = visible
      ? [
          zIndex !== undefined && `:host { z-index: ${zIndex} !important }`,
          offset && `:host { --vfm-swipe-offset: ${offset} !important; --vfm-swipe-progress: ${progress} !important }`,
          (interactive || leaving) && ':host { pointer-events: none }',
          !leaving && '::slotted(:not([slot="overlay"])), slot > div { pointer-events: auto }',
          transition && `::slotted(:not([slot])) { transition: ${transition} !important }`,
        ].filter(Boolean).join('\n')
      : ':host { display: none !important }'
    if (rules !== this.#rules)
      write(this.#sheet, rules)
    this.#rules = rules
  }

  #renderOverlay({ shown, classes }: LayerState, className: string, own: HTMLElement | undefined) {
    const overlay = this.options.hideOverlay ? undefined : own ?? this.#overlay
    this.core.setElement('overlay', overlay)
    this.#overlaySlot.hidden = !shown || !overlay
    if (own)
      setClasses(own, classes)
    if (overlay !== this.#overlay) {
      this.#overlay.remove()
      return
    }
    this.#overlay.hidden = !shown
    this.#overlay.className = className
    /** The classes as well, for a transition that the page has written. */
    this.#overlay.setAttribute('part', `overlay ${classes}`.trim())
    if (!this.#overlay.parentNode)
      this.#overlaySlot.before(this.#overlay)
  }

  #renderContent({ visible, layers }: ModalState, view: ModalView['content'], box: HTMLElement | undefined) {
    const isNew = box !== this.#box
    this.#box = box
    this.core.setElement('content', box)
    this.#contentSlot.hidden = !layers.content.shown
    if (!box) {
      /** The focus has to leave the page behind the modal, and goes on to the content once that is there. */
      setDefault(this, 'tabindex', visible ? '-1' : undefined)
      return
    }

    /** Those that stay are in the sheet of the shadow root. */
    const classes = view.class.split(' ').filter(name => !/^vfm(?:--|__)/.test(name)).join(' ')
    setClasses(box, classes)
    setDefault(box, 'tabindex', visible ? `${view.tabindex}` : undefined)
    if (isNew && getActiveElement(this) === this)
      this.#autofocus(box)
    setDefault(this, 'tabindex', undefined)
    const transform = visible ? view.style.transform : undefined
    if (transform || this.#transform)
      box.style.transform = transform ?? ''
    this.#transform = transform
    this.#renderBanner(box, isNew, visible, classes)
  }

  /** The bars belong into the content, which is the page's: they lie over it, and move along. */
  #renderBanner(box: HTMLElement, isNew: boolean, visible: boolean, classes: string) {
    const { showSwipeBanner, preventNavigationGestures } = this.options
    const own = showSwipeBanner
      ? [...box.querySelectorAll<HTMLElement>('[slot="swipe-banner"]')].find(element => element.closest(this.localName) === this)
      : undefined
    const banner = visible && !own && (showSwipeBanner || preventNavigationGestures) ? this.#banner : own
    this.core.setElement('swipeBanner', banner)
    if (banner !== this.#banner) {
      this.#banner.remove()
      return
    }
    this.#banner.className = `vfm-swipe-banner-container ${classes}`
    Object.assign(this.#banner.style, {
      left: `${box.offsetLeft}px`,
      top: `${box.offsetTop}px`,
      width: `${box.offsetWidth}px`,
      height: `${box.offsetHeight}px`,
      transform: this.#transform ?? '',
    })
    if (isNew || !this.#banner.parentNode)
      this.watch(box)
    if (!this.#banner.parentNode)
      this.#contentSlot.after(this.#banner)
  }
}
