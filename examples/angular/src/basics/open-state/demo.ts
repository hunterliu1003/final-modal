import { Component, signal } from '@angular/core'
import { ConfirmModal } from '../confirm-modal/confirm-modal'

@Component({
  selector: 'app-demo',
  imports: [ConfirmModal],
  template: `
    <main class="stage">
      <button type="button" class="button" (click)="open.set(true)">Cancel visit</button>
    </main>
    <app-confirm-modal
      [(open)]="open"
      title="Cancel your visit?"
      text="Friday, May 14 at 11:00, two tickets."
      yes="Cancel visit"
      no="Keep visit"
      (confirm)="open.set(false)"
    />
  `,
})
export class Demo {
  protected readonly open = signal(false)
}
