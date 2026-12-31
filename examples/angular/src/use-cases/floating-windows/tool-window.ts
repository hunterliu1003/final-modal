import type { ElementRef } from '@angular/core'
import type { Place } from './floating-window'
import { afterRenderEffect, ApplicationRef, Component, inject, input, linkedSignal, model, signal, viewChild, ViewEncapsulation } from '@angular/core'
import { FinalModal, FinalModalContent } from '@final-modal/angular'
import { makeFloating } from './floating-window'

let count = 0

/** Where it was moved to stays while it is closed. */
@Component({
  selector: 'app-tool-window',
  imports: [FinalModal, FinalModalContent],
  template: `
    <!-- In its place: Tab goes through the windows in the order of the page, not in that in which they were opened. -->
    <final-modal
      [(open)]="open"
      [appendTo]="false"
      class="window"
      contentClass="window__content"
      [contentStyle]="{
        '--left': place().left,
        '--top': place().top,
        '--width': place().width,
        '--height': place().height,
        '--min-width': min().width,
        '--min-height': min().height,
      }"
      contentTransition="window"
      [zIndexFn]="zIndexFn"
      background="interactive"
      [focusTrap]="false"
      [lockScroll]="false"
      hideOverlay
      [aria-label]="title()"
      (beforeClose)="returnFocus()"
    >
      <ng-container *finalModalContent="let close">
        <!-- Without a tabindex, Safari gives a button that is pressed no focus. The arrow keys need it. -->
        <button #bar type="button" tabindex="0" class="window__bar" aria-label="Move {{ title() }}" [aria-describedby]="hint">{{ title() }}</button>
        <button type="button" class="icon-button window__close" aria-label="Close {{ title() }}" (click)="close()">
          <i class="icon icon--x"></i>
        </button>
        <div class="window__body"><ng-content /></div>
        <button #corner type="button" tabindex="0" class="window__corner" aria-label="Resize {{ title() }}" [aria-describedby]="hint"></button>
        <span [id]="hint" hidden>With the arrow keys, further with Shift</span>
      </ng-container>
    </final-modal>
  `,
  styleUrl: './floating-window.css',
  encapsulation: ViewEncapsulation.None,
})
export class ToolWindow {
  readonly open = model<boolean>()
  readonly title = input.required<string>()
  /** Where it opens first: `100cqw` and `100cqh` are the right and the bottom of the screen. */
  readonly start = input.required<Place>()
  readonly min = input.required<{ width: string, height: string }>()

  private readonly app = inject(ApplicationRef)
  private readonly bar = viewChild<ElementRef<HTMLElement>>('bar')
  private readonly corner = viewChild<ElementRef<HTMLElement>>('corner')
  private readonly level = signal(0)
  private opener: Element | null = null

  protected readonly hint = `window-hint-${++count}`
  protected readonly place = linkedSignal<Place, Place>({ source: this.start, computation: (start, last) => last?.value ?? start })
  protected readonly zIndexFn = () => 100 + this.level()

  constructor() {
    afterRenderEffect((onCleanup) => {
      const bar = this.bar()?.nativeElement
      const corner = this.corner()?.nativeElement
      if (!bar || !corner)
        return
      onCleanup(makeFloating(bar, corner, {
        change: (next) => {
          this.place.update(place => ({ ...place, ...next }))
          /** At once: the next key looks up in the page where it is. */
          this.app.tick()
        },
        level: level => this.level.set(level),
      }))
    })

    /** Without a focus trap, the modal leaves the focus alone. */
    afterRenderEffect(() => {
      const bar = this.bar()?.nativeElement
      if (!bar || !this.open())
        return
      this.opener = document.activeElement
      bar.focus()
    })
  }

  /** Before the modal closes: from then on it is inert, and what is in it loses the focus. */
  protected returnFocus() {
    if (this.opener instanceof HTMLElement && this.bar()?.nativeElement.closest('.window')?.contains(document.activeElement))
      this.opener.focus()
  }
}
