# @final-modal/angular

Modals and dialogs for Angular 22: focus trap, scroll lock, stacking, transitions, swipe to close, and modals you open from code. You write the markup and the styles. It works with and without zone.js, and with server rendering.

[Documentation](https://angular.final-modal.org) · [Use cases](https://angular.final-modal.org/use-cases) · [Changelog](https://github.com/hunterliu1003/final-modal/blob/master/packages/angular/CHANGELOG.md)

## Install

```sh
npm install @final-modal/angular@beta
```

It is in beta: please [tell us](https://github.com/hunterliu1003/final-modal/issues) what does not work.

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

Angular creates what is in `*finalModalContent` when the modal opens; it can be on anything within the modal. The boxes around it belong to `<final-modal>`, so their styles go into `src/styles.css` as well:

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

## Build your own on it

A component can hand its content on to the modal:

```ts
import { Component, input, model } from '@angular/core'
import { FinalModal, FinalModalContent } from '@final-modal/angular'

@Component({
  selector: 'app-sheet',
  imports: [FinalModal, FinalModalContent],
  template: `
    <final-modal [(open)]="open" class="center" contentClass="card" [aria-label]="label()">
      <ng-container *finalModalContent>
        <header><ng-content select="h2" /></header>
        <ng-content />
      </ng-container>
    </final-modal>
  `,
})
export class Sheet {
  readonly open = model<boolean>()
  readonly label = input.required<string>()
}
```

Keep `<ng-content>` within `*finalModalContent`: without it, Angular loses the content of a closed modal when it hydrates a page from a server ([angular/angular#72132](https://github.com/angular/angular/issues/72132)).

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
