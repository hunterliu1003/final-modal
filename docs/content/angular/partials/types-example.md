```ts [src/app/sheet.ts]
import type { SwipeDirection } from '@final-modal/angular'
import { Component, input, model } from '@angular/core'
import { FinalModal } from '@final-modal/angular'

@Component({
  selector: 'app-sheet',
  imports: [FinalModal],
  template: `
    <final-modal [(open)]="open" contentTransition="vfm-slide-down" [swipeToClose]="swipe()">
      <ng-content />
    </final-modal>
  `,
})
export class Sheet {
  readonly open = model<boolean>()
  readonly swipe = input<SwipeDirection>('down')
}
```
