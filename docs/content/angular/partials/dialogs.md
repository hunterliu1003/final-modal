```ts [edit-profile.ts]
import { Component, effect, inject, signal } from '@angular/core'
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog'
import { FinalModal, FinalModalContent } from '@final-modal/angular'

@Component({
  selector: 'app-edit-profile',
  imports: [FinalModal, FinalModalContent, MatDialogModule],
  template: `
    <mat-dialog-content>
      <button type="button" (click)="open.set(true)">Delete</button>

      <final-modal [(open)]="open" [appendTo]="false">
        <p *finalModalContent>…</p>
      </final-modal>
    </mat-dialog-content>
  `,
})
export class EditProfile {
  protected readonly open = signal(false)

  constructor() {
    const dialog = inject(MatDialogRef)
    effect(() => {
      dialog.disableClose = this.open()
    })
  }
}
```

From a panel of `cdkConnectedOverlay`, a modal opens above it wherever you declare it. Only `Esc` would close both: `[cdkConnectedOverlayDisableClose]="open()"` leaves the panel open.
