import { Component, output } from '@angular/core'
import { FinalModal, FinalModalContent } from '@final-modal/angular'

let count = 0

@Component({
  selector: 'app-keep-dialog',
  imports: [FinalModal, FinalModalContent],
  template: `
    <final-modal
      class="keep"
      overlayClass="keep__overlay"
      contentClass="keep__content"
      overlayTransition="steps-overlay"
      contentTransition="keep"
      [focusTrap]="{ initialFocus: '.button' }"
      aria-labelledby="{{ id }}-title"
      aria-describedby="{{ id }}-text"
    >
      <ng-container *finalModalContent="let close">
        <h2 id="{{ id }}-title">Keep this booking for later?</h2>
        <p id="{{ id }}-text" class="muted">Nothing is booked yet. What you entered stays while this page is open.</p>
        <button type="button" class="button button--primary" (click)="keep.emit(); close()">Keep for later</button>
        <button type="button" class="button" (click)="close()">Go on booking</button>
        <button type="button" class="button keep__discard" (click)="discard.emit(); close()">Discard</button>
      </ng-container>
    </final-modal>
  `,
})
export class KeepDialog {
  readonly keep = output()
  readonly discard = output()

  protected readonly id = `keep-${++count}`
}
