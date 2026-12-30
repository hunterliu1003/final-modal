| Library | In a modal |
|---|---|
| Angular Material | `<mat-select>` and `<mat-autocomplete>` work as they are. Menus and date pickers need the directive below |
| ng-select | It works as it is. In a `<final-dialog>`, it needs the directive below |
| spartan/ui | Its select works as it is, but not in a `<final-dialog>` |
| NG-ZORRO | It needs the directive below. `Esc` closes a `<final-modal>` with the popup, and with a dropdown menu also a `<final-dialog>` |
| PrimeNG | `<p-select>` and `<p-datepicker>` work as they are. `<p-menu>` and `<p-popover>` need `appendTo="body"` and `[focusTrap]="false"` on the modal, and do not work in a `<final-dialog>` |
| ng-bootstrap | It works as it is. `Esc` closes a `<final-modal>` with a date picker or a popover |
| ngx-bootstrap | It works as it is, the date picker of a `<final-dialog>` with a `container` in the dialog. `Esc` closes the modal with it |

Libraries that build on the Angular CDK put their popups into one container at the end of `<body>`. This directive gives the content of a modal one of its own:

```ts [modal-overlays.ts]
import { OverlayContainer } from '@angular/cdk/overlay'
import { Directive, ElementRef, forwardRef, inject } from '@angular/core'

@Directive({
  selector: '[appModalOverlays]',
  providers: [{ provide: OverlayContainer, useExisting: forwardRef(() => ModalOverlays) }],
})
export class ModalOverlays extends OverlayContainer {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement

  protected override _createContainer() {
    super._createContainer()
    this.host.append(this._containerElement!)
  }
}
```

```html
<final-modal [(open)]="open">
  <form *finalModalContent appModalOverlays>
    <button type="button" [matMenuTriggerFor]="sort">Sort by</button>
    <mat-menu #sort>…</mat-menu>
  </form>
</final-modal>
```
