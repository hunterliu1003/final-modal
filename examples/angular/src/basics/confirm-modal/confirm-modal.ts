import type { ElementRef } from '@angular/core'
import { Component, input, model, output, viewChild, ViewEncapsulation } from '@angular/core'
import { FinalModal, FinalModalContent } from '@final-modal/angular'

export interface Question {
  title: string
  text: string
  /** What the two buttons do, in a word or two. */
  yes: string
  no: string
  danger?: boolean
}

let count = 0

@Component({
  selector: 'app-confirm-modal',
  imports: [FinalModal, FinalModalContent],
  template: `
    <final-modal
      [(open)]="open"
      [modalId]="modalId()"
      class="confirm"
      overlayClass="confirm__overlay"
      contentClass="confirm__content"
      overlayTransition="confirm"
      contentTransition="confirm"
      [focusTrap]="focusTrap"
      aria-labelledby="{{ id }}-title"
      aria-describedby="{{ id }}-text"
      (closed)="closed.emit()"
    >
      <ng-container *finalModalContent="let close">
        <h2 id="{{ id }}-title">{{ title() }}</h2>
        <p id="{{ id }}-text">{{ text() }}</p>
        <div class="confirm__buttons">
          <button #harmless type="button" class="button" (click)="close()">{{ no() }}</button>
          <button type="button" class="button" [class]="danger() ? 'confirm__danger' : 'button--primary'" (click)="confirm.emit()">{{ yes() }}</button>
        </div>
      </ng-container>
    </final-modal>
  `,
  styleUrl: './confirm-modal.css',
  /** The boxes around the content belong to `<final-modal>`. */
  encapsulation: ViewEncapsulation.None,
})
export class ConfirmModal {
  readonly open = model<boolean>()
  readonly modalId = input<string>()
  readonly title = input.required<string>()
  readonly text = input.required<string>()
  readonly yes = input.required<string>()
  readonly no = input.required<string>()
  readonly danger = input(false)
  readonly confirm = output()
  readonly closed = output()

  private readonly harmless = viewChild.required<ElementRef<HTMLButtonElement>>('harmless')
  protected readonly id = `confirm-${++count}`
  protected readonly focusTrap = { initialFocus: () => this.harmless().nativeElement.focus({ preventScroll: true }) }
}
