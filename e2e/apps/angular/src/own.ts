import type { ElementRef } from '@angular/core'
import type { StoppableEvent } from '@final-modal/angular'
import { Component, input, output, viewChild } from '@angular/core'
import { injectModalLifecycle } from '@final-modal/angular'
import { HOST } from './fixture'

@Component({
  selector: 'own-dialog',
  host: HOST,
  template: `
    <dialog
      #dialog
      id="l"
      (cancel)="$event.preventDefault(); modal.setOpen(false)"
      (close)="dialog.open || modal.reportClosed()"
    >
      <ng-content />
    </dialog>
  `,
})
export class OwnDialog {
  readonly open = input<boolean>()
  readonly openChange = output<boolean>()
  readonly beforeOpen = output<StoppableEvent>()
  readonly opened = output<void>()
  readonly beforeClose = output<StoppableEvent>()
  readonly closed = output<void>()
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog')
  readonly modal = injectModalLifecycle(this, {
    open: () => this.dialog().nativeElement.showModal(),
    close: () => this.dialog().nativeElement.close(),
  })
}
