import { Component, inject, signal } from '@angular/core'
import { bootstrapApplication } from '@angular/platform-browser'
import { FinalDialog, FinalModal, FinalModalContent, FinalModals } from '@final-modal/angular'
import { answer, ask, NAMES } from '../../../mixed/island'

@Component({
  selector: '#angular',
  imports: [FinalDialog, FinalModal, FinalModalContent],
  template: `
    <final-modal [(open)]="modal" class="center" contentClass="box" aria-label="angular">
      @for (name of names; track name) {
        <button (click)="ask(name)">{{ name }}</button>
      }
    </final-modal>
    <final-dialog [(open)]="dialog" aria-label="angular-dialog">
      <ng-container *finalModalContent>
        @for (name of names; track name) {
          <button (click)="ask(name)">{{ name }}</button>
        }
      </ng-container>
    </final-dialog>
  `,
})
class Island {
  private readonly modals = inject(FinalModals)
  protected readonly modal = signal(false)
  protected readonly dialog = signal(false)
  protected readonly names = NAMES
  protected readonly ask = ask

  constructor() {
    answer({
      'angular': () => this.modal.set(true),
      'angular-dialog': () => this.dialog.set(true),
      'close all of angular': () => this.modals.closeAll(),
    })
  }
}

bootstrapApplication(Island)
