import { afterNextRender, Component, inject } from '@angular/core'
import { FinalModal, FinalModalContent, FinalModals } from '@final-modal/angular'
import { texts } from '../../shared/texts'
import { PageBehind } from './page-behind'

@Component({
  selector: 'modal-by-id',
  imports: [FinalModal, FinalModalContent, PageBehind],
  template: `
    <page-behind (open)="open()" />
    <final-modal
      modalId="greeting"
      class="modal"
      contentClass="card"
      contentTransition="vfm-fade"
      overlayTransition="vfm-fade"
      aria-labelledby="modal-title"
    >
      <ng-container *finalModalContent="let close">
        <h2 id="modal-title" class="modal__title">By id</h2>
        <p class="modal__text">{{ text }}</p>
        <div class="modal__buttons">
          <button type="button" class="button" (click)="close()">Close</button>
        </div>
      </ng-container>
    </final-modal>
  `,
})
export class ModalById {
  protected readonly text = texts['By id']
  private readonly modals = inject(FinalModals)

  constructor() {
    afterNextRender(() => this.open())
  }

  protected open() {
    void this.modals.open('greeting')
  }
}
