import type { ElementRef, TemplateRef } from '@angular/core'
import type { OpenModal, StoppableEvent } from '@final-modal/angular'
import { NgTemplateOutlet } from '@angular/common'
import { Component, contentChild, inject, input, linkedSignal, model, output, signal, viewChild, ViewEncapsulation } from '@angular/core'
import { FinalModal, FinalModalContent, FinalModals } from '@final-modal/angular'
import { nudge } from './motion'

let count = 0

/** Shows its `<ng-template #content>`, and `<ng-template #footer>` if there is one. */
@Component({
  selector: 'app-panel',
  imports: [FinalModal, FinalModalContent, NgTemplateOutlet],
  template: `
    <final-modal
      [(open)]="open"
      [modalId]="id"
      class="panel"
      overlayClass="panel__overlay"
      contentClass="panel__content"
      [contentStyle]="{ '--above': above() }"
      overlayTransition="panel-overlay"
      contentTransition="panel"
      overlayBehavior="persist"
      swipeToClose="right"
      aria-labelledby="{{ id }}-title"
      (beforeClose)="onBeforeClose($event)"
    >
      <ng-container *finalModalContent="let close">
        <div #header class="panel__header">
          <h2 id="{{ id }}-title">{{ title() }}</h2>
          <button type="button" class="icon-button" aria-label="Close" (click)="close()">
            <i class="icon icon--x"></i>
          </button>
        </div>
        <div class="panel__body">
          <ng-container [ngTemplateOutlet]="content()" />
        </div>
        @if (footer(); as footer) {
          <div class="panel__footer">
            <ng-container [ngTemplateOutlet]="footer" />
          </div>
        }
        <p class="visually-hidden" role="status">
          @for (shown of [{ attempt: attempts() }]; track shown.attempt) {
            <span>{{ status() }}</span>
          }
        </p>
      </ng-container>
    </final-modal>
  `,
  styleUrl: './panel.css',
  encapsulation: ViewEncapsulation.None,
})
export class Panel {
  readonly title = input.required<string>()
  /** What a screen reader says as soon as it changes. */
  readonly status = input('')
  /** Meanwhile nothing closes the panel. */
  readonly busy = input(false)
  readonly open = model<boolean>()
  readonly beforeClose = output<StoppableEvent>()

  private readonly header = viewChild.required<ElementRef<HTMLElement>>('header')
  protected readonly content = contentChild.required<TemplateRef<unknown>>('content')
  protected readonly footer = contentChild<TemplateRef<unknown>>('footer')
  protected readonly id = `panel-${++count}`

  /** How many panels lie on top of this one. One that leaves does not count any more, and keeps its own place in the stack. */
  protected readonly above = linkedSignal<readonly OpenModal[], number>({
    source: inject(FinalModals).opened,
    computation: (opened, before) => {
      const staying = opened.filter(({ status }) => status !== 'closing')
      const index = staying.findIndex(({ modalId }) => modalId === this.id)
      return index < 0 ? before?.value ?? 0 : staying.length - 1 - index
    },
  })

  /** To close it while it was busy. Each has the status read again. */
  protected readonly attempts = signal(0)

  protected onBeforeClose(event: StoppableEvent) {
    if (!this.busy()) {
      this.beforeClose.emit(event)
      return
    }
    event.stop()
    this.attempts.update(attempts => attempts + 1)
    nudge(this.header().nativeElement.parentElement!)
  }
}
