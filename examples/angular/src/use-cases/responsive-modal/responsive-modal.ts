import type { ElementRef, TemplateRef } from '@angular/core'
import { NgTemplateOutlet } from '@angular/common'
import { afterRenderEffect, Component, contentChild, input, model, signal, viewChild, ViewEncapsulation } from '@angular/core'
import { FinalModal, FinalModalContent } from '@final-modal/angular'

let count = 0

/** Shows its `<ng-template #content>`, and `<ng-template #footer>` if there is one. Both start anew each time it opens. */
@Component({
  selector: 'app-responsive-modal',
  imports: [FinalModal, FinalModalContent, NgTemplateOutlet],
  template: `
    <final-modal
      [(open)]="open"
      class="responsive-modal"
      overlayClass="responsive-modal__overlay"
      contentClass="responsive-modal__content"
      overlayTransition="responsive-modal-overlay"
      [contentTransition]="wide() ? 'responsive-modal-dialog' : 'responsive-modal-sheet'"
      [swipeToClose]="wide() ? 'none' : 'down'"
      [focusTrap]="focusTrap"
      [aria-labelledby]="id"
      [aria-describedby]="description() && id + '-description'"
    >
      <ng-container *finalModalContent="let close">
        <div class="responsive-modal__header">
          <h2 [id]="id">{{ title() }}</h2>
          @if (description()) {
            <p id="{{ id }}-description">{{ description() }}</p>
          }
          <button type="button" class="icon-button" aria-label="Close" (click)="close()">
            <i class="icon icon--x"></i>
          </button>
        </div>
        <div #body class="responsive-modal__body" tabindex="0">
          <ng-container [ngTemplateOutlet]="content()" />
        </div>
        @if (footer(); as footer) {
          <div class="responsive-modal__footer">
            <ng-container [ngTemplateOutlet]="footer" />
          </div>
        }
      </ng-container>
    </final-modal>
  `,
  styleUrl: './responsive-modal.css',
  encapsulation: ViewEncapsulation.None,
})
export class ResponsiveModal {
  readonly open = model<boolean>()
  readonly title = input.required<string>()
  readonly description = input<string>()

  private readonly body = viewChild.required<ElementRef<HTMLElement>>('body')
  protected readonly content = contentChild.required<TemplateRef<unknown>>('content')
  protected readonly footer = contentChild<TemplateRef<unknown>>('footer')
  protected readonly id = `responsive-modal-${++count}`
  protected readonly focusTrap = { initialFocus: () => this.body().nativeElement.focus({ preventScroll: true }) }

  /** Whether it is a dialog, for what CSS cannot decide. */
  protected readonly wide = signal(false)

  constructor() {
    afterRenderEffect((onCleanup) => {
      const query = matchMedia('(width >= 40rem)')
      const follow = () => this.wide.set(query.matches)
      follow()
      query.addEventListener('change', follow)
      onCleanup(() => query.removeEventListener('change', follow))
    })
  }
}
