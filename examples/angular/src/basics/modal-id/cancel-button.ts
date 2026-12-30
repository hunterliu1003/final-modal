import { Component, inject } from '@angular/core'
import { FinalModals } from '@final-modal/angular'

@Component({
  selector: 'app-cancel-button',
  host: { style: 'display: contents' },
  template: `<button type="button" class="button" (click)="modals.open('cancel-visit')">Cancel visit</button>`,
})
export class CancelButton {
  protected readonly modals = inject(FinalModals)
}
