import type { ElementRef } from '@angular/core'
import type { DialogOptions } from '@final-modal/core'
import { NgTemplateOutlet } from '@angular/common'
import { afterRenderEffect, ChangeDetectionStrategy, Component, computed, input, output, untracked, viewChild } from '@angular/core'
import { createDialog } from '@final-modal/core'
import { injectLifecycle } from './lifecycle'
import { FinalAttributes, ModalElement, toBoolean } from './modal-element'
import { toState } from './modals'

/**
 * A native `<dialog>`, without any style of its own. Unlike `FinalModal`, it is in the page while it is closed, and it leaves
 * the scroll of the page alone unless told otherwise. The browser gives the focus to the first control inside, or to the one
 * with an `autofocus` attribute.
 */
@Component({
  selector: 'final-dialog',
  imports: [FinalAttributes, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog
      #dialog
      [finalAttributes]="ownAttributes()"
      [class]="class()"
      [style]="style()"
      [attr.closedby]="closedby()"
      (cancel)="onCancel($event)"
      (close)="onClose($event)"
    >
      <ng-content />
      @if (status() !== 'closed') {
        @for (content of lazyContents(); track content) {
          <ng-container [ngTemplateOutlet]="content.template" [ngTemplateOutletContext]="contentContext" />
        }
      }
    </dialog>
  `,
})
export class FinalDialog extends ModalElement {
  /**
   * Open with `showModal()`, or with `show()` when false.
   * @default true
   */
  readonly modal = input(undefined, { transform: toBoolean })
  /**
   * Lock the scroll of the page while the dialog is open.
   * @default false
   */
  readonly lockScroll = input(undefined, { transform: toBoolean })
  /** What closes it besides the page: `any` for a click outside and Esc, `closerequest` for Esc, or `none`. */
  readonly closedby = input<'any' | 'closerequest' | 'none'>()

  /** The native `cancel` event, by Esc or `closedby`. `$event.preventDefault()` keeps the dialog open. */
  readonly dialogCancel = output<Event>()
  /** The native `close` event. */
  readonly dialogClose = output<Event>()

  private readonly options = computed<Record<keyof DialogOptions, boolean | undefined>>(() => ({
    modal: this.modal(),
    lockScroll: this.lockScroll(),
  }))

  private readonly dialog = injectLifecycle(this.openInput, this, (config) => {
    const dialog = createDialog({ ...config, options: () => untracked(this.options) })
    return {
      ...dialog,
      hasFallen: () => {
        const { nativeElement } = this.element()
        /** The DOM of a unit test has neither popovers nor a top layer: there it would be shown again and again. */
        return 'popover' in nativeElement && nativeElement.matches('[open]:not(:modal)')
      },
    }
  })

  private readonly state = toState(this.dialog)
  readonly status = computed(() => this.state().status)
  protected readonly toggle = this.dialog.toggle
  private readonly element = viewChild.required<ElementRef<HTMLDialogElement>>('dialog')

  constructor() {
    super()
    afterRenderEffect(() => this.dialog.setElement(this.element().nativeElement))
  }

  protected onCancel(event: Event) {
    /** The one of a file input inside bubbles up to the dialog. */
    if (event.target !== event.currentTarget)
      return
    this.dialogCancel.emit(event)
    this.dialog.onCancel(event)
  }

  protected onClose(event: Event) {
    this.dialog.onClose(() => this.dialogClose.emit(event))
  }
}
