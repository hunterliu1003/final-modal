import { Component } from '@angular/core'
import { injectModal } from '@final-modal/angular'
import { ConfirmModal } from '../confirm-modal/confirm-modal'

@Component({
  selector: 'app-demo',
  template: `
    <main class="stage">
      <button type="button" class="button" (click)="modal.open()">Cancel visit</button>
    </main>
  `,
})
export class Demo {
  protected readonly modal = injectModal({
    component: ConfirmModal,
    inputs: {
      title: 'Cancel your visit?',
      text: 'Friday, May 14 at 11:00, two tickets.',
      yes: 'Cancel visit',
      no: 'Keep visit',
    },
    outputs: {
      confirm: () => { this.modal.close() },
    },
  })
}
