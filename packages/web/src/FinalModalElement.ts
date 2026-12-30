import type { ElementView, LayerState, ModalState, ModalView } from '@final-modal/core'
import type { Listens, ModalEventMap } from './ModalElement'
import type { FinalModalOptions } from './options'
import { contains, createModal, createTransitions, getActiveElement, getModalView, isClipped, moveInto } from '@final-modal/core'
import { h, setClasses, setDefault } from './dom'
import { ModalElement } from './ModalElement'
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

/**
 * A modal with the content that is written in it. The element fills the screen, and its first child is the box that moves.
 * Every option is a property. As an attribute it is written with dashes, and one that is on by default is turned off by `no-`.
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
      clickOutside: () => this.emit('clickoutside'),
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
  #transform: string | undefined

  constructor() {
    super()
    /** Not from HTML, which a page with Trusted Types refuses. */
    const root = this.attachShadow({ mode: 'open' })
    root.append(this.#overlaySlot, this.#contentSlot)
    root.addEventListener('slotchange', () => this.refresh())
    this.adoptedCallback()
  }

  protected sheets(document: Document) {
    this.#sheet = sheetOf(this.#rules, document)
    return [modalStyles(document), this.#sheet]
  }

  /** As a `<dialog>` does. */
  #autofocus() {
    if (!contains(this, getActiveElement(this)))
      this.querySelector<HTMLElement>('[autofocus]')?.focus()
  }

  protected render(waiting: boolean) {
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
        moveInto(state.coveringDialog ?? this.opener.place, this)
    }
    this.#renderHost(state, root.style)
    this.#renderOverlay(state.layers.overlay, overlay.class)
    this.#renderContent(state, content)
  }

  #renderHost({ visible, leaving }: ModalState, { zIndex, '--vfm-swipe-offset': offset, '--vfm-swipe-progress': progress }: ElementView['style']) {
    const interactive = this.options.background === 'interactive'
    setDefault(this, 'role', visible ? 'dialog' : undefined)
    setDefault(this, 'aria-modal', visible && !interactive ? 'true' : undefined)

    const rules = visible
      ? [
          zIndex !== undefined && `:host { z-index: ${zIndex} !important }`,
          offset && `:host { --vfm-swipe-offset: ${offset} !important; --vfm-swipe-progress: ${progress} !important }`,
          (interactive || leaving) && ':host { pointer-events: none }',
          !leaving && '::slotted(:not([slot="overlay"])), slot > div { pointer-events: auto }',
        ].filter(Boolean).join('\n')
      : ':host { display: none !important }'
    if (rules !== this.#rules)
      write(this.#sheet, rules)
    this.#rules = rules
  }

  #renderOverlay({ shown, classes }: LayerState, className: string) {
    const own = this.querySelector<HTMLElement>(':scope > [slot="overlay"]')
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

  #renderContent({ visible, layers }: ModalState, view: ModalView['content']) {
    const box = this.querySelector<HTMLElement>(':scope > :not([slot], script, style, template, link)') ?? undefined
    this.core.setElement('content', box)
    this.#contentSlot.hidden = !layers.content.shown
    if (!box)
      return

    /** Those that stay are in the sheet of the shadow root. */
    const classes = view.class.split(' ').filter(name => !/^vfm(?:--|__)/.test(name)).join(' ')
    setClasses(box, classes)
    setDefault(box, 'tabindex', visible ? `${view.tabindex}` : undefined)
    const transform = visible ? view.style.transform : undefined
    if (transform || this.#transform)
      box.style.transform = transform ?? ''
    this.#transform = transform
    this.#renderBanner(box, visible, classes)
  }

  /** The bars belong into the content, which is the page's: they lie over it, and move along. */
  #renderBanner(box: HTMLElement, visible: boolean, classes: string) {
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
    if (!this.#banner.parentNode) {
      this.#contentSlot.after(this.#banner)
      this.watch(box)
    }
  }
}
