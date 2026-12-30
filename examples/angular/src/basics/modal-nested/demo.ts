import { Component, inject, signal, ViewEncapsulation } from '@angular/core'
import { FinalModal, FinalModalContent, FinalModals } from '@final-modal/angular'
import { ConfirmModal } from '../confirm-modal/confirm-modal'

@Component({
  selector: 'app-demo',
  imports: [ConfirmModal, FinalModal, FinalModalContent],
  template: `
    <main class="stage">
      <h1>Friday, May 14</h1>
      <p>You come at {{ time() }}{{ group() ? ', with a group' : '' }}.</p>
      <button type="button" class="button" (click)="timesOpen.set(true)">Change the time</button>
    </main>

    <final-modal
      [(open)]="timesOpen"
      class="time"
      overlayClass="time__overlay"
      contentClass="time__content"
      overlayTransition="time"
      contentTransition="time"
      aria-labelledby="time-title"
    >
      <ng-container *finalModalContent>
        <h2 id="time-title">When do you come?</h2>
        <p>The rooms are quiet until noon, and fill up after lunch.</p>
        <fieldset class="time__options" aria-labelledby="time-title">
          @for (option of ['10:00', '12:00', '14:00', '16:00']; track option) {
            <label><input type="radio" name="time" [value]="option" [checked]="option === time()" (change)="time.set(option)">{{ option }}</label>
          }
        </fieldset>
        <div class="time__buttons">
          <button type="button" class="button" (click)="group() ? group.set(false) : groupRateOpen.set(true)">
            {{ group() ? 'Drop the group rate' : 'Coming as a group?' }}
          </button>
          <button type="button" class="button button--primary" (click)="timesOpen.set(false)">Done</button>
        </div>
      </ng-container>
    </final-modal>

    <app-confirm-modal
      [(open)]="groupRateOpen"
      title="Group rate"
      text="From ten people on, a ticket is €14 instead of €18, and a guide shows you around."
      yes="Take the group rate"
      no="Back"
      (confirm)="takeGroupRate()"
    />
  `,
  styleUrl: './pick-a-time.css',
  encapsulation: ViewEncapsulation.None,
})
export class Demo {
  private readonly modals = inject(FinalModals)
  protected readonly time = signal('12:00')
  protected readonly group = signal(false)
  protected readonly timesOpen = signal(false)
  protected readonly groupRateOpen = signal(false)

  protected takeGroupRate() {
    this.group.set(true)
    this.modals.closeAll()
  }
}
