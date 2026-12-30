import { Component, signal } from '@angular/core'
import { injectModal } from '@final-modal/angular'
import { ConfirmModal } from './confirm-modal'

@Component({
  selector: 'app-demo',
  template: `
    <main class="stage">
      <h1>Your visit</h1>
      <p role="status">{{ cancelled() ? 'It is cancelled. Your money is on its way.' : 'Friday, May 14 at 11:00, two tickets' }}</p>
      <!-- One button, so that the focus has somewhere to come back to. -->
      <button type="button" class="button" (click)="cancelled() ? cancelled.set(false) : modal.open()">
        {{ cancelled() ? 'Book it again' : 'Cancel visit' }}
      </button>
    </main>
  `,
})
export class Demo {
  protected readonly cancelled = signal(false)

  protected readonly modal = injectModal({
    component: ConfirmModal,
    inputs: {
      title: 'Cancel your visit?',
      text: 'Friday, May 14 at 11:00, two tickets. You get your money back.',
      yes: 'Cancel visit',
      no: 'Keep visit',
      danger: true,
    },
    outputs: {
      confirm: () => {
        this.cancelled.set(true)
        this.modal.close()
      },
    },
  })
}
