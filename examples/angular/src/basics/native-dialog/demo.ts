import { Component, signal, ViewEncapsulation } from '@angular/core'
import { FinalDialog } from '@final-modal/angular'
import { hours } from './hours'

@Component({
  selector: 'app-demo',
  imports: [FinalDialog],
  template: `
    <main class="stage">
      <h1>Come and see us</h1>
      <p role="status">{{ remind() ? 'We remind you 30 minutes before we close.' : 'We are open six days a week.' }}</p>
      <button type="button" class="button" (click)="open.set(true)">Opening hours</button>
    </main>

    <final-dialog [(open)]="open" class="hours-dialog" closedby="any" aria-labelledby="hours-title" (dialogClose)="readAnswer($event)">
      <!-- It takes the focus, or the browser would scroll to the first button. -->
      <h2 id="hours-title" tabindex="-1" autofocus>Opening hours</h2>
      <dl>
        @for (entry of hours; track entry.days) {
          <div>
            <dt>{{ entry.days }}</dt>
            <dd>{{ entry.open }}</dd>
          </div>
        }
      </dl>
      <form method="dialog">
        <p>Shall we remind you before we close?</p>
        <div class="hours-dialog__buttons">
          <button class="button" value="no">No, thanks</button>
          <button class="button button--primary" value="yes">Remind me</button>
        </div>
      </form>
    </final-dialog>
  `,
  styleUrl: './hours-dialog.css',
  encapsulation: ViewEncapsulation.None,
})
export class Demo {
  protected readonly hours = hours
  protected readonly open = signal(false)
  protected readonly remind = signal(false)

  protected readAnswer(event: Event) {
    const dialog = event.target as HTMLDialogElement
    if (dialog.returnValue)
      this.remind.set(dialog.returnValue === 'yes')
    /** The browser keeps it, also when Esc closes the dialog the next time. */
    dialog.returnValue = ''
  }
}
