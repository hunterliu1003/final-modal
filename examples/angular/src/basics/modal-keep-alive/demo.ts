import { Component, DestroyRef, inject, signal } from '@angular/core'
import { injectModal } from '@final-modal/angular'
import { NoteModal } from './note-modal'

@Component({
  selector: 'app-demo',
  template: `
    <main class="stage">
      <h1>How was your visit?</h1>
      <p role="status">{{ sent() ? 'Thank you. We read every note.' : 'Your note goes to the people who hang the art.' }}</p>
      <button type="button" class="button button--primary" (click)="modal.open()">Write a note</button>
    </main>
  `,
})
export class Demo {
  protected readonly sent = signal(false)

  protected readonly modal = injectModal({
    component: NoteModal,
    keepMounted: true,
    outputs: {
      send: () => this.send(),
    },
  })

  constructor() {
    /** Kept mounted, the modal does not go away with this component. */
    inject(DestroyRef).onDestroy(this.modal.destroy)
  }

  private async send() {
    this.sent.set(true)
    /** Opened again before it was gone, it stays. */
    if (await this.modal.close() === 'closed')
      this.modal.destroy()
  }
}
