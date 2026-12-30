import { DestroyRef, Directive, effect, inject, TemplateRef, untracked, ViewContainerRef } from '@angular/core'
import { FinalModal } from './final-modal'
import { ModalElement } from './modal-element'

export interface FinalModalContentContext {
  /** Closes the modal: `*finalModalContent="let close"`. */
  $implicit: () => void
}

/**
 * On anything within a `<final-modal>` or a `<final-dialog>`: Angular creates it when the modal opens, and destroys it once that
 * has closed. What is written there without it is created together with the page, whether the modal opens or not.
 * @example
 * ```html
 * <final-modal [(open)]="open">
 *   <app-settings *finalModalContent="let close" (saved)="close()" />
 * </final-modal>
 * ```
 */
@Directive({ selector: 'ng-template[finalModalContent]' })
export class FinalModalContent {
  constructor() {
    const modal = inject(ModalElement, { optional: true })
    if (!modal)
      throw new Error('[Final Modal] *finalModalContent has to be within a <final-modal> or a <final-dialog>.')
    const container = inject(ViewContainerRef)
    const template = inject<TemplateRef<FinalModalContentContext>>(TemplateRef)
    effect(() => {
      const mounted = modal.mounted()
      untracked(() => {
        if (mounted)
          container.createEmbeddedView(template, { $implicit: () => void modal.close() })
        else
          container.clear()
      })
    })
  }

  static ngTemplateContextGuard(_: FinalModalContent, _context: unknown): _context is FinalModalContentContext {
    return true
  }
}

/** On what to swipe with `showSwipeBanner`, in place of a bar at each side of the screen. */
@Directive({ selector: 'ng-template[finalModalSwipeBanner]' })
export class FinalModalSwipeBanner {
  constructor() {
    const { ownSwipeBanner } = inject(FinalModal)
    const template = inject<TemplateRef<unknown>>(TemplateRef)
    ownSwipeBanner.set(template)
    inject(DestroyRef).onDestroy(() => ownSwipeBanner.update(current => current === template ? undefined : current))
  }
}
