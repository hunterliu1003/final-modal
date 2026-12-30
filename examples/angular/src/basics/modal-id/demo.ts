import { Component, inject } from '@angular/core'
import { FinalModals } from '@final-modal/angular'
import { ConfirmModal } from '../confirm-modal/confirm-modal'
import { CancelButton } from './cancel-button'

@Component({
  selector: 'app-demo',
  imports: [CancelButton, ConfirmModal],
  template: `
    <main class="stage">
      <app-cancel-button />
    </main>
    <app-confirm-modal
      modalId="cancel-visit"
      title="Cancel your visit?"
      text="Friday, May 14 at 11:00, two tickets."
      yes="Cancel visit"
      no="Keep visit"
      (confirm)="modals.close('cancel-visit')"
    />
  `,
})
export class Demo {
  protected readonly modals = inject(FinalModals)
}
