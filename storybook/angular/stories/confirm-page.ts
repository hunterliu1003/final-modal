import { Component, signal } from '@angular/core'
import { injectModal } from '@final-modal/angular'
import { ConfirmModal } from './confirm-modal'
import { PageBehind } from './page-behind'

@Component({
  selector: 'confirm-page',
  imports: [PageBehind],
  template: `<page-behind (open)="confirm.open()">Your answer: {{ answer() }}</page-behind>`,
})
export class ConfirmPage {
  protected readonly answer = signal('none')

  protected readonly confirm = injectModal({
    component: ConfirmModal,
    defaultOpen: true,
    outputs: {
      answer: (given) => {
        this.answer.set(given)
        void this.confirm.close()
      },
    },
  })
}
