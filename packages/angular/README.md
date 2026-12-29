# @final-modal/angular

Modals and dialogs for Angular 22: focus trap, scroll lock, stacking, transitions, swipe to close, and modals you open from code. You write the markup and the styles. It works with and without zone.js, and with server rendering.

[Documentation](https://angular.final-modal.org) · [Use cases](https://angular.final-modal.org/use-cases) · [Changelog](https://github.com/hunterliu1003/final-modal/blob/master/packages/angular/CHANGELOG.md)

## Install

```sh
npm install @final-modal/angular@beta
```

Import the stylesheet once, in `src/styles.css`: from a `.ts` file it would not reach the page. It is small, and sits in the cascade layer `vfm`, so that your own styles win:

```css
@import '@final-modal/angular/style.css';
```

With Tailwind CSS, declare the layer first: `@layer vfm;` above `@import "tailwindcss";`.

## Declare a modal

```ts
import { Component, signal } from '@angular/core'
import { FinalModal, FinalModalContent } from '@final-modal/angular'

@Component({
  selector: 'app-edit-profile',
  imports: [FinalModal, FinalModalContent],
  template: `
    <button (click)="open.set(true)">Edit profile</button>
    <final-modal [(open)]="open" class="center" contentClass="card" aria-labelledby="edit-profile">
      <ng-container *finalModalContent="let close">
        <h2 id="edit-profile">Edit profile</h2>
        <button (click)="close()">Done</button>
      </ng-container>
    </final-modal>
  `,
})
export class EditProfile {
  protected readonly open = signal(false)
}
```

Angular creates what is in `*finalModalContent` when the modal opens. The boxes around it belong to `<final-modal>`, so their styles go into `src/styles.css` as well:

```css
.center {
  display: flex;
  align-items: center;
  justify-content: center;
}

.card {
  padding: 1.5rem;
  border-radius: 0.75rem;
  background: Canvas;
}
```

## Open one from code

Any component that renders a `<final-modal>` without `open` can be opened from code. It shows next to the component that calls `injectModal()`, and sees what that one provides:

```ts
import { Component, input, output } from '@angular/core'
import { FinalModal, FinalModalContent, injectModal } from '@final-modal/angular'

@Component({
  selector: 'app-delete-file',
  imports: [FinalModal, FinalModalContent],
  template: `
    <final-modal class="center" contentClass="card" aria-label="Delete a file">
      <ng-container *finalModalContent="let close">
        <p>Delete {{ file() }}?</p>
        <button (click)="close()">Cancel</button>
        <button (click)="confirmed.emit()">Delete</button>
      </ng-container>
    </final-modal>
  `,
})
class DeleteFile {
  readonly file = input.required<string>()
  readonly confirmed = output<void>()
}

@Component({
  selector: 'app-file-menu',
  template: `<button (click)="deleteFile.open()">Delete</button>`,
})
export class FileMenu {
  readonly file = input.required<string>()
  protected readonly deleteFile = injectModal({
    component: DeleteFile,
    inputs: () => ({ file: this.file() }),
    outputs: { confirmed: () => this.deleteFile.close() },
  })
}
```

`<final-dialog>` is the same for the native `<dialog>`.

## License

MIT
