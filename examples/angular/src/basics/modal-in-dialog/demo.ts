import { Component, signal, ViewEncapsulation } from '@angular/core'
import { FinalDialog } from '@final-modal/angular'
import { ConfirmModal } from '../confirm-modal/confirm-modal'

const tour = [
  { title: 'The Unicorn Rests in a Garden', room: 'West Wing 1' },
  { title: 'Under the Wave off Kanagawa', room: 'East Wing 2' },
  { title: 'Wheat Field with Cypresses', room: 'North Hall 1' },
]

@Component({
  selector: 'app-demo',
  imports: [ConfirmModal, FinalDialog],
  template: `
    <main class="stage">
      <h1>Your tour</h1>
      <p>{{ stops().length }} stops</p>
      <button type="button" class="button" (click)="tourOpen.set(true)">See the stops</button>
    </main>

    <final-dialog [(open)]="tourOpen" class="tour-dialog" aria-labelledby="tour-title">
      <!-- It takes the focus, or the browser would scroll to the first button. -->
      <h2 id="tour-title" tabindex="-1" autofocus>Your tour</h2>
      @if (stops().length) {
        <ol>
          @for (stop of stops(); track stop.title) {
            <li>
              <span class="work-title">{{ stop.title }}</span>
              <span class="muted">{{ stop.room }}</span>
            </li>
          }
        </ol>
      }
      @else {
        <p class="muted">No stops yet.</p>
      }
      <div class="tour-dialog__buttons">
        <button type="button" class="button" (click)="stops().length ? questionOpen.set(true) : stops.set(tour)">
          {{ stops().length ? 'Remove all stops' : 'Put them back' }}
        </button>
        <button type="button" class="button button--primary" (click)="tourOpen.set(false)">Done</button>
      </div>
    </final-dialog>

    <app-confirm-modal
      [(open)]="questionOpen"
      title="Remove all stops?"
      text="You start again with an empty tour."
      yes="Remove all"
      no="Keep them"
      [danger]="true"
      (confirm)="removeAll()"
    />
  `,
  styleUrl: './tour-dialog.css',
  encapsulation: ViewEncapsulation.None,
})
export class Demo {
  protected readonly tour = tour
  protected readonly stops = signal(tour)
  protected readonly tourOpen = signal(false)
  protected readonly questionOpen = signal(false)

  protected removeAll() {
    this.stops.set([])
    this.questionOpen.set(false)
  }
}
