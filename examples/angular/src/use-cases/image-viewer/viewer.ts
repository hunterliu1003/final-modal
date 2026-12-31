import type { ElementRef } from '@angular/core'
import type { FocusTrapOptions, TransitionOptions } from '@final-modal/angular'
import type { ViewerImage } from './image-viewer'
import { NgTemplateOutlet } from '@angular/common'
import { afterRenderEffect, Component, computed, contentChild, input, model, signal, TemplateRef, untracked, viewChild, viewChildren, ViewEncapsulation } from '@angular/core'
import { FinalModal, FinalModalContent } from '@final-modal/angular'
import { fly, onSlide, reveal, setGrip } from './image-viewer'

/** What is in it is the caption of an image: `<ng-template let-image>`. */
@Component({
  selector: 'app-viewer',
  imports: [FinalModal, FinalModalContent, NgTemplateOutlet],
  host: {
    '(document:keydown.arrowleft)': 'onArrow($event, -1)',
    '(document:keydown.arrowright)': 'onArrow($event, 1)',
  },
  template: `
    <final-modal
      [(open)]="open"
      class="viewer"
      overlayClass="viewer__backdrop"
      contentClass="viewer__content"
      overlayTransition="viewer-backdrop"
      [contentTransition]="transition"
      swipeToClose="down"
      [focusTrap]="focusTrap"
      [aria-label]="image()?.title"
      [style]="{ '--color': image()?.color }"
    >
      <ng-container *finalModalContent="let close">
        <div class="viewer__bar">
          <button type="button" class="icon-button" aria-label="Previous" [aria-disabled]="index() === 0" (click)="show(index() - 1)">
            <i class="icon icon--chevron-left"></i>
          </button>
          <p role="status"><span class="visually-hidden">{{ image()?.title }}, </span>{{ index() + 1 }} of {{ images().length }}</p>
          <button type="button" class="icon-button" aria-label="Next" [aria-disabled]="index() === images().length - 1" (click)="show(index() + 1)">
            <i class="icon icon--chevron-right"></i>
          </button>
          <button type="button" class="icon-button" aria-label="Close" (click)="close()">
            <i class="icon icon--x"></i>
          </button>
        </div>

        <!-- Without the last one, the mouse drags the image away. -->
        <div
          #strip
          class="viewer__strip"
          [style.--index]="index()"
          [style.--count]="images().length"
          (pointerdown)="setGrip($event)"
          (dragstart)="$event.preventDefault()"
        >
          @for (slide of images(); track slide.large; let i = $index) {
            <figure
              class="viewer__slide"
              [style.--width]="slide.width"
              [style.--height]="slide.height"
              [inert]="i !== index()"
              (click)="onSlideClick($event)"
            >
              <div #picture class="viewer__picture" [style.background]="slide.color">
                <img [src]="slide.small" [alt]="slide.alt" decoding="sync">
                @if (i >= index() - 1 && i <= index() + 1) {
                  <img #large [src]="slide.large" alt="" (load)="showOnceDecoded(large)">
                }
              </div>
              <figcaption class="viewer__caption" tabindex="0">
                <ng-container [ngTemplateOutlet]="caption()" [ngTemplateOutletContext]="{ $implicit: slide }" />
              </figcaption>
            </figure>
          }
        </div>
      </ng-container>
    </final-modal>
  `,
  styleUrl: './image-viewer.css',
  encapsulation: ViewEncapsulation.None,
})
export class Viewer {
  readonly open = model<boolean>()
  readonly index = model.required<number>()
  readonly images = input.required<ViewerImage[]>()
  /** What an image grows out of and shrinks back into: an element that shows the whole image, and can have the focus. */
  readonly thumbnail = input.required<(index: number) => HTMLElement | null>()

  private readonly strip = viewChild<ElementRef<HTMLElement>>('strip')
  private readonly pictures = viewChildren<ElementRef<HTMLElement>>('picture')
  /** While a picture is away from it, its place on the page is empty, and in sight. */
  private readonly away = signal(false)

  protected readonly caption = contentChild.required(TemplateRef)
  protected readonly image = computed<ViewerImage | undefined>(() => this.images()[this.index()])
  protected readonly setGrip = setGrip

  protected readonly focusTrap: FocusTrapOptions = {
    preventScroll: true,
    setReturnFocus: previous => this.thumbnail()(this.index()) ?? previous,
  }

  protected readonly transition: TransitionOptions = {
    name: 'viewer',
    onEnter: () => {
      this.away.set(true)
      return this.flyTo('in')
    },
    onLeave: () => {
      /** It can be out of sight again: turning a phone moves everything. */
      this.showPlace()
      return this.flyTo('out')
    },
    onAfterLeave: () => this.away.set(false),
  }

  constructor() {
    afterRenderEffect((onCleanup) => {
      const strip = this.strip()?.nativeElement
      if (strip && this.open())
        onCleanup(onSlide(strip, { index: this.index, count: () => this.images().length, end: index => this.show(index) }))
    })

    afterRenderEffect((onCleanup) => {
      const place = this.away() && this.thumbnail()(this.index())
      if (!place)
        return
      place.style.opacity = '0'
      onCleanup(() => place.style.opacity = '')
    })

    afterRenderEffect(() => {
      this.index()
      untracked(() => this.showPlace())
    })
  }

  protected show(index: number) {
    if (!this.images()[index])
      return
    this.index.set(index)
    /** A caption that has the focus gets inert, and keys would go nowhere. */
    const strip = this.strip()!.nativeElement
    if (strip.contains(document.activeElement))
      strip.parentElement!.focus()
  }

  protected onArrow({ target }: Event, step: number) {
    if (this.strip()?.nativeElement.parentElement!.contains(target as Node))
      this.show(this.index() + step)
  }

  /** Beside the picture and its caption. */
  protected onSlideClick({ target, currentTarget }: Event) {
    if (target === currentTarget)
      this.open.set(false)
  }

  protected showOnceDecoded(large: HTMLImageElement) {
    large.decode().then(() => large.style.opacity = '1', () => {})
  }

  private showPlace() {
    const place = this.away() && this.thumbnail()(this.index())
    if (place)
      reveal(place)
  }

  private async flyTo(direction: 'in' | 'out') {
    const picture = this.pictures()[this.index()]?.nativeElement
    const place = this.thumbnail()(this.index())
    if (picture && place)
      await fly(picture, place, direction)
  }
}
