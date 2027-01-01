```ts [In your template]
import { Component, signal } from '@angular/core'
import { FinalModal, FinalModalContent } from '@final-modal/angular'

@Component({
  selector: 'app-opening-hours',
  imports: [FinalModal, FinalModalContent],
  template: `
    <button (click)="open.set(true)">Opening hours</button>

    <final-modal
      [(open)]="open"
      class="center"
      contentClass="card"
      contentTransition="vfm-fade"
      overlayTransition="vfm-fade"
      aria-labelledby="hours"
    >
      <ng-container *finalModalContent>
        <h2 id="hours">Opening hours</h2>
        <p>Daily from 10 to 6, on Fridays until 9.</p>
      </ng-container>
    </final-modal>
  `,
})
export class OpeningHours {
  protected readonly open = signal(false)
}
```

```ts [From code]
import { Component, input } from '@angular/core'
import { injectModal } from '@final-modal/angular'
import { ConfirmModal } from './confirm-modal'

@Component({
  selector: 'app-cancel-visit',
  template: `<button (click)="modal.open()">Cancel visit</button>`,
})
export class CancelVisit {
  readonly visit = input.required<string>()

  protected readonly modal = injectModal({
    component: ConfirmModal,
    inputs: {
      title: 'Cancel your visit?',
      text: 'You get your money back.',
      yes: 'Cancel visit',
      no: 'Keep visit',
    },
    outputs: {
      confirm: () => this.cancel(),
    },
  })

  private async cancel() {
    await fetch(`/visits/${this.visit()}`, { method: 'DELETE' })
    this.modal.close()
  }
}
```
