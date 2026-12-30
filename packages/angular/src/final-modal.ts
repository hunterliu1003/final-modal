import type { ElementRef, TemplateRef } from '@angular/core'
import type { FocusTrapOptions, ModalOptions, ModalTransition, SwipeDirection, ViewOptions } from '@final-modal/core'
import type { Attributes, BooleanInput, StyleInput } from './modal-element'
import { NgTemplateOutlet } from '@angular/common'
import { afterRenderEffect, ChangeDetectionStrategy, Component, computed, DestroyRef, inject, input, NgZone, output, signal, untracked, viewChild } from '@angular/core'
import { createModal, createTransitions, getModalView, isClipped, moveInto } from '@final-modal/core'
import { injectLifecycle, setElementOf } from './lifecycle'
import { FinalAttributes, ModalElement, toBoolean } from './modal-element'
import { toState } from './modals'
import { Slot } from './slot'

/**
 * Covers the page while it is open: it keeps the focus, locks the scroll, and closes by Esc or a click outside, each unless told
 * otherwise. The markup and the styles are yours. Angular creates what is in `*finalModalContent` when it opens.
 */
@Component({
  selector: 'final-modal',
  imports: [FinalAttributes, NgTemplateOutlet],
  providers: [{ provide: ModalElement, useExisting: FinalModal }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (mounted()) {
      <div
        #root
        [finalAttributes]="rootAttributes()"
        [class]="view().root.class + ' ' + (class() ?? '')"
        [style]="style()"
        [style.display]="view().root.style.display"
        [style.visibility]="view().root.style.visibility"
        [style.z-index]="view().root.style.zIndex"
        [style.--vfm-swipe-offset]="view().root.style['--vfm-swipe-offset']"
        [style.--vfm-swipe-progress]="view().root.style['--vfm-swipe-progress']"
      >
        @if (!hideOverlay()) {
          <div
            #overlay
            [class]="view().overlay.class + ' ' + (overlayClass() ?? '')"
            [style]="overlayStyle()"
            [style.display]="view().overlay.style.display"
            [style.visibility]="view().overlay.style.visibility"
            aria-hidden="true"
          ></div>
        }
        <div
          #content
          [class]="view().content.class + ' ' + (contentClass() ?? '')"
          [style]="contentStyle()"
          [style.display]="view().content.style.display"
          [style.visibility]="view().content.style.visibility"
          [style.transform]="view().content.style.transform"
          [attr.tabindex]="view().content.tabindex"
        >
          <ng-content />
          @if (showSwipeBanner() || preventNavigationGestures()) {
            <div #swipeBanner class="vfm-swipe-banner-container">
              @if (showSwipeBanner() && ownSwipeBanner(); as banner) {
                <ng-container [ngTemplateOutlet]="banner" />
              }
              @else {
                <div class="vfm-swipe-banner-back"></div>
                <div class="vfm-swipe-banner-forward"></div>
              }
            </div>
          }
        </div>
      </div>
    }
  `,
})
export class FinalModal extends ModalElement {
  /**
   * Where to render it: an element or its selector, or `false` for where it is declared.
   * @default 'body'
   */
  readonly appendTo = input<string | Element | DocumentFragment | false | null>()
  /**
   * Keep the closed modal in the DOM: hidden with `display`, or with `visibility`, which also keeps its layout.
   * @default false
   */
  readonly keepMounted = input(undefined, { transform: (value: BooleanInput | 'visibility') => value === 'visibility' ? value : toBoolean(value) })
  /**
   * Do not render an overlay.
   * @default false
   */
  readonly hideOverlay = input(undefined, { transform: toBoolean })
  /**
   * Of the open modals with `auto`, only the topmost shows its overlay. One with `persist` always does.
   * @default 'auto'
   */
  readonly overlayBehavior = input<'auto' | 'persist'>()
  /**
   * Close by a click outside the content.
   * @default true
   */
  readonly clickToClose = input(undefined, { transform: toBoolean })
  /**
   * Close by Esc.
   * @default true
   */
  readonly escToClose = input(undefined, { transform: toBoolean })
  /**
   * With `interactive`, clicks go through to the page behind the modal. For its keyboard and its scroll to work as well,
   * set `focusTrap` and `lockScroll` to `false`.
   * @default 'non-interactive'
   */
  readonly background = input<'interactive' | 'non-interactive'>()
  /**
   * Options of focus-trap, or `false` for none.
   * @default {}
   */
  readonly focusTrap = input<false | FocusTrapOptions>()
  /**
   * Lock the scroll of the page while the modal is open.
   * @default true
   */
  readonly lockScroll = input(undefined, { transform: toBoolean })
  /**
   * Keep the room of the scrollbar that a locked page loses.
   * @default true
   */
  readonly reserveScrollBarGap = input(undefined, { transform: toBoolean })
  /**
   * The z-index of the modal at `index` of the open ones.
   * @default ({ index }) => 1000 + 2 * index
   */
  readonly zIndexFn = input<(context: { index: number }) => number | undefined>()
  /**
   * Close by swiping in this direction. It moves the content with `transform`: place that with flex, grid, `inset` or `translate`.
   * @default 'none'
   */
  readonly swipeToClose = input<SwipeDirection>()
  /**
   * How many pixels a swipe has to go before the content follows it.
   * @default 0
   */
  readonly threshold = input<number>()
  /**
   * Swipe from the banner only.
   * @default false
   */
  readonly showSwipeBanner = input(undefined, { transform: toBoolean })
  /**
   * Keep mobile Safari from going back or forward by a swipe from the edge.
   * @default false
   */
  readonly preventNavigationGestures = input(undefined, { transform: toBoolean })
  /** How the content enters and leaves: a CSS transition such as `vfm-fade`, or its options. Without one, it does so at once. */
  readonly contentTransition = input<ModalTransition>()
  /** How the overlay enters and leaves. */
  readonly overlayTransition = input<ModalTransition>()
  /** For the box around the content. */
  readonly contentClass = input<string | null>()
  /** For the box around the content. */
  readonly contentStyle = input<StyleInput>()
  /** For the backdrop behind the content. */
  readonly overlayClass = input<string | null>()
  /** For the backdrop behind the content. */
  readonly overlayStyle = input<StyleInput>()

  /** A click outside the content while `clickToClose` is false. */
  readonly clickOutside = output<void>()

  private readonly zone = inject(NgZone)
  private readonly slot = inject(Slot, { optional: true })
  /** False while it is in a part of the page that is hidden. */
  private readonly present = signal(false)
  /** @internal */
  readonly ownSwipeBanner = signal<TemplateRef<unknown> | undefined>(undefined)

  private readonly options = computed<Record<keyof ModalOptions, unknown> & ViewOptions>(() => ({
    keepMounted: this.keepMounted() ?? this.slot?.keeps(this),
    hideOverlay: this.hideOverlay(),
    overlayBehavior: this.overlayBehavior(),
    clickToClose: this.clickToClose(),
    escToClose: this.escToClose(),
    background: this.background(),
    focusTrap: this.focusTrap(),
    lockScroll: this.lockScroll(),
    reserveScrollBarGap: this.reserveScrollBarGap(),
    zIndexFn: this.zIndexFn(),
    swipeToClose: this.swipeToClose(),
    threshold: this.threshold(),
    showSwipeBanner: this.showSwipeBanner(),
    preventNavigationGestures: this.preventNavigationGestures(),
  }))

  private readonly modal = injectLifecycle(this.openInput, this, (config) => {
    /** Its element has content this early only when hydration is about to take over what a server rendered. */
    let rendered = !config.modals?.server && this.host.childElementCount > 0
    const modal = createModal({
      ...config,
      events: { ...config.events, clickOutside: () => this.clickOutside.emit() },
      options: () => untracked(this.options),
      transitions: createTransitions({
        content: () => untracked(this.contentTransition),
        overlay: () => untracked(this.overlayTransition),
      }),
      topLayer: root => untracked(this.appendTo) === false && isClipped(root),
    })
    return {
      ...modal,
      mount: () => {
        this.present.set(true)
        modal.mount(rendered)
        rendered = false
      },
      suspend: () => {
        this.present.set(false)
        modal.suspend()
      },
    }
  })

  private readonly state = toState(this.modal)
  readonly status = computed(() => this.state().status)
  protected readonly toggle = this.modal.toggle
  protected readonly view = computed(() => getModalView(this.state(), this.options()))
  /** @internal */
  readonly mounted = computed(() => this.view().mounted)
  protected readonly rootAttributes = computed<Attributes>(() => {
    const { role, ...attributes } = this.ownAttributes()
    return { 'aria-modal': this.background() === 'interactive' ? undefined : true, 'role': role ?? 'dialog', ...attributes }
  })

  private readonly root = viewChild<ElementRef<HTMLElement>>('root')
  private readonly overlay = viewChild<ElementRef<HTMLElement>>('overlay')
  private readonly content = viewChild<ElementRef<HTMLElement>>('content')
  private readonly swipeBanner = viewChild<ElementRef<HTMLElement>>('swipeBanner')

  /** Looked up once each time it is mounted: something else that matches later would take the modal along. */
  private readonly target = computed(() => this.root() && targetOf(this.appendTo()))
  private readonly place = computed(() => !this.present() || this.appendTo() === false
    ? this.host
    : this.state().coveringDialog ?? this.target())

  constructor() {
    super()
    /** Rendered in its own element first, where a server puts it and hydration looks for it. */
    afterRenderEffect({
      write: () => {
        const root = this.root()?.nativeElement
        const place = this.place()
        if (root && place) {
          moveInto(place, root)
          setElementOf(this.modal, root)
        }
      },
    })
    afterRenderEffect(() => {
      const { root, overlay, content, swipeBanner } = this
      const elements = { root: root(), overlay: overlay(), content: content(), swipeBanner: swipeBanner() }
      this.zone.run(() => Object.entries(elements).forEach(([name, element]) =>
        this.modal.setElement(name as keyof typeof elements, element?.nativeElement)))
    })
    /** Angular only removes what is still in its place. */
    inject(DestroyRef).onDestroy(() => this.root()?.nativeElement.remove())
  }
}

function targetOf(appendTo: string | Element | DocumentFragment | false | null | undefined) {
  if (typeof appendTo !== 'string')
    return appendTo || document.body
  const target = document.querySelector(appendTo)
  if (!target)
    console.warn(`[Final Modal] Nothing matches appendTo="${appendTo}": the modal is in the body instead.`)
  return target ?? document.body
}
