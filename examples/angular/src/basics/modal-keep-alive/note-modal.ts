import { Component, output, signal, ViewEncapsulation } from '@angular/core'
import { FinalModal, FinalModalContent } from '@final-modal/angular'

let count = 0

@Component({
  selector: 'app-note-modal',
  imports: [FinalModal, FinalModalContent],
  template: `
    <final-modal
      class="note"
      overlayClass="note__overlay"
      contentClass="note__content"
      overlayTransition="note"
      contentTransition="note"
      [focusTrap]="{ initialFocus: 'textarea' }"
      aria-labelledby="{{ id }}-title"
    >
      <form *finalModalContent="let close" (submit)="submit($event)">
        <h2 id="{{ id }}-title">A note to the museum</h2>
        <label class="field">
          <span>What did you like, and what not?</span>
          <textarea #field required [value]="note()" (input)="note.set(field.value)"></textarea>
        </label>
        <div class="note__buttons">
          <button type="button" class="button" (click)="close()">Later</button>
          <button type="submit" class="button button--primary">Send</button>
        </div>
      </form>
    </final-modal>
  `,
  styleUrl: './note.css',
  encapsulation: ViewEncapsulation.None,
})
export class NoteModal {
  readonly send = output<string>()

  protected readonly id = `note-${++count}`
  protected readonly note = signal('')

  protected submit(event: SubmitEvent) {
    event.preventDefault()
    this.send.emit(this.note())
  }
}
