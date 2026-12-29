import type { Signal } from '@angular/core'
import type { ModalCloseResult, ModalId, ModalOpenResult, ModalStatus, ModalToggle, StoppableEvent } from '@final-modal/core'
import { booleanAttribute, computed, contentChild, Directive, effect, ElementRef, inject, input, output, Renderer2 } from '@angular/core'
import { FinalModalContent } from './content'

export type BooleanInput = boolean | `${boolean}` | '' | null | undefined

/** `hideOverlay` alone stands for `true`, as an attribute of HTML does. Without a value it is left to its default, which `booleanAttribute` makes `false`. */
export function toBoolean(value: BooleanInput) {
  return value == null ? undefined : booleanAttribute(value)
}

export type Attributes = Record<string, string | number | boolean | null | undefined>

/** As text, or an object with a value for each property. */
export type StyleInput = string | Record<string, string | number | null | undefined> | null | undefined

/** Angular has no binding for attributes whose names are only known at runtime. */
@Directive({ selector: '[finalAttributes]' })
export class FinalAttributes {
  readonly finalAttributes = input.required<Attributes>()

  constructor() {
    const element: Element = inject(ElementRef).nativeElement
    const renderer = inject(Renderer2)
    let names: string[] = []
    effect(() => {
      const attributes = this.finalAttributes()
      for (const name of new Set([...names, ...Object.keys(attributes)])) {
        const value = attributes[name]
        if (value == null)
          renderer.removeAttribute(element, name)
        else
          renderer.setAttribute(element, name, String(value))
      }
      names = Object.keys(attributes)
    })
  }
}

/** What `<final-modal>` and `<final-dialog>` have in common. Their own element only marks the place: what is written on it goes to the element that shows the modal. */
@Directive({
  host: {
    '[attr.id]': 'null',
    '[attr.class]': 'null',
    '[attr.role]': 'null',
    '[attr.aria-label]': 'null',
    '[attr.aria-labelledby]': 'null',
    '[attr.aria-describedby]': 'null',
  },
})
export abstract class ModalElement {
  /**
   * Whether it is open: `[(open)]`, or `[open]="true"` for one that starts open. The modal also opens and closes by itself, and
   * `openChange` tells. To refuse, stop `beforeOpen` or `beforeClose`.
   */
  readonly openInput = input(undefined, { alias: 'open', transform: toBoolean })
  /** For `FinalModals` to open and close it from elsewhere. */
  readonly modalId = input<ModalId>()
  readonly id = input<string>()
  readonly role = input<string>()
  readonly ariaLabel = input<string>(undefined, { alias: 'aria-label' })
  readonly ariaLabelledby = input<string>(undefined, { alias: 'aria-labelledby' })
  readonly ariaDescribedby = input<string>(undefined, { alias: 'aria-describedby' })
  /** Any other attribute, such as `data-testid`: Angular hands a component only those it declares. */
  readonly attributes = input<Attributes>()
  /** For the element that shows the modal. The one of a `<final-modal>` fills the screen: `contentClass` goes to the box in it. */
  readonly class = input<string | null>()
  /** For the element that shows the modal. The one of a `<final-modal>` fills the screen: `contentStyle` goes to the box in it. */
  readonly style = input<StyleInput>()

  /** It opened or closed. */
  readonly openChange = output<boolean>()
  /** Before it opens. `$event.stop()` keeps it closed. */
  readonly beforeOpen = output<StoppableEvent>()
  /** Its enter transition has ended. */
  readonly opened = output<void>()
  /** Before it closes. `$event.stop()` keeps it open. */
  readonly beforeClose = output<StoppableEvent>()
  /** Its leave transition has ended. */
  readonly closed = output<void>()

  /** Where it is right now. */
  abstract readonly status: Signal<ModalStatus>
  protected abstract readonly toggle: ModalToggle

  protected readonly host: HTMLElement = inject(ElementRef).nativeElement
  /** Not of a modal further inside. */
  protected readonly lazyContent = contentChild(FinalModalContent, { descendants: false })
  protected readonly contentContext = { $implicit: () => void this.toggle(false) }
  protected readonly ownAttributes = computed<Attributes>(() => ({
    'id': this.id(),
    'role': this.role(),
    'aria-label': this.ariaLabel(),
    'aria-labelledby': this.ariaLabelledby(),
    'aria-describedby': this.ariaDescribedby(),
    ...this.attributes(),
  }))

  constructor() {
    /** A binding would give way to the `display` of a static `style`. */
    this.host.removeAttribute('style')
    this.host.style.display = 'contents'
  }

  /** Resolves once it has opened, or with why it did not. */
  open(): Promise<ModalOpenResult> {
    return this.toggle(true)
  }

  /** Resolves once it has closed, or with why it did not. */
  close(): Promise<ModalCloseResult> {
    return this.toggle(false)
  }
}
