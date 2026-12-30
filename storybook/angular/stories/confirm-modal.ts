import { Component, output } from '@angular/core'
import { FinalModal } from '@final-modal/angular'
import { texts } from '../../shared/texts'

@Component({
  selector: 'confirm-modal',
  imports: [FinalModal],
  template: `
    <final-modal
      class="modal"
      contentClass="card"
      contentTransition="vfm-fade"
      overlayTransition="vfm-fade"
      aria-labelledby="modal-title"
    >
      <h2 id="modal-title" class="modal__title">Are you sure?</h2>
      <p class="modal__text">{{ text }}</p>
      <div class="modal__buttons">
        <button type="button" class="button button--primary" (click)="answer.emit('yes')">Yes</button>
        <button type="button" class="button" (click)="answer.emit('no')">No</button>
      </div>
    </final-modal>
  `,
})
export class ConfirmModal {
  readonly answer = output<string>()
  protected readonly text = texts.Confirm
}
