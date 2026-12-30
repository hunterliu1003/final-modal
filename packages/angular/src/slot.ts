import type { ModalHandle } from '@final-modal/core'
import { computed, Directive, ElementRef, inject, signal } from '@angular/core'
import { ModalElement } from './modal-element'

/** On the component that `injectModal()` creates, for the modal in it to find what opens it. */
@Directive({ host: { '[style.display]': 'display()' } })
export class Slot {
  readonly element: HTMLElement = inject(ElementRef).nativeElement
  handle?: ModalHandle
  keepMounted = false
  /** The one that took the handle: a modal in its content is not the one to open. */
  readonly modal = signal<object | undefined>(undefined)
  /** One that takes the place of another is opened from code as well, although an `open` of its component has a value by then. */
  taken = false
  /** Whether it stays in the page once it has closed. */
  keeps(modal: object) {
    return this.modal() === modal && this.keepMounted
  }

  /** Its modal is elsewhere in the page, and an empty element would still count as an item of a flex or grid container. */
  protected readonly display = computed(() => this.modal() instanceof ModalElement ? 'contents' : null)
}
