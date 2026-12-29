import { Directive, inject, TemplateRef } from '@angular/core'

export interface FinalModalContentContext {
  /** Closes the modal: `*finalModalContent="let close"`. */
  $implicit: () => void
}

/**
 * On the content of a `<final-modal>` or a `<final-dialog>`: Angular creates it when the modal opens, and destroys it once that
 * has closed. What is written into the modal without it is created together with the page, whether the modal opens or not, and
 * comes first.
 * @example
 * ```html
 * <final-modal [(open)]="open">
 *   <app-settings *finalModalContent="let close" (saved)="close()" />
 * </final-modal>
 * ```
 */
@Directive({ selector: 'ng-template[finalModalContent]' })
export class FinalModalContent {
  readonly template = inject<TemplateRef<FinalModalContentContext>>(TemplateRef)

  static ngTemplateContextGuard(_: FinalModalContent, _context: unknown): _context is FinalModalContentContext {
    return true
  }
}

/** On what to swipe with `showSwipeBanner`, in place of a bar at each side of the screen. */
@Directive({ selector: 'ng-template[finalModalSwipeBanner]' })
export class FinalModalSwipeBanner {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef)
}
