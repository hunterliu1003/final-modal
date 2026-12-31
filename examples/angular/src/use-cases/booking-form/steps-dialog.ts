import type { ElementRef } from '@angular/core'
import type { StoppableEvent } from '@final-modal/angular'
import { NgTemplateOutlet } from '@angular/common'
import { afterNextRender, afterRenderEffect, ApplicationRef, Component, computed, contentChildren, DestroyRef, Directive, inject, input, model, output, signal, TemplateRef, viewChild, viewChildren, ViewEncapsulation } from '@angular/core'
import { FinalModal, FinalModalContent } from '@final-modal/angular'
import { autoHeight } from '../../lib/auto-height'
import { showField } from '../../lib/show-field'
import { followKeyboard } from './keyboard'

/** A step in `<app-steps-dialog>`, under its heading: `<ng-template appStep="Who is coming?">`. */
@Directive({ selector: 'ng-template[appStep]' })
export class Step {
  readonly heading = input.required<string>({ alias: 'appStep' })
  readonly content = inject(TemplateRef)
}

let count = 0

/** The last step is the end: it is not counted, and nothing goes back from it. What is in here besides the steps is the summary. */
@Component({
  selector: 'app-steps-dialog',
  imports: [FinalModal, FinalModalContent, NgTemplateOutlet],
  template: `
    <final-modal
      [(open)]="open"
      class="steps"
      overlayClass="steps__overlay"
      contentClass="steps__content"
      overlayTransition="steps-overlay"
      contentTransition="steps"
      overlayBehavior="persist"
      [swipeToClose]="isSheet() ? 'down' : 'none'"
      [focusTrap]="focusTrap"
      [aria-label]="title()"
      (beforeOpen)="beforeOpen.emit()"
      (beforeClose)="beforeClose.emit($event)"
    >
      <form
        #form
        *finalModalContent="let close"
        novalidate
        (submit)="$event.preventDefault(); ended() ? close() : goOn(form)"
        (focusin)="showField($event)"
      >
        <div class="steps__bar">
          @if (step() && !ended()) {
            <button type="button" class="icon-button steps__back" aria-label="Back" (click)="goBack()">
              <i class="icon icon--chevron-left"></i>
            </button>
          }
          @if (!ended()) {
            <span id="{{ id }}-count" class="steps__count" [style.--progress]="(step() + 1) / count()">Step {{ step() + 1 }} of {{ count() }}</span>
          }
          <button type="button" class="icon-button steps__close" aria-label="Close" (click)="close()">
            <i class="icon icon--x"></i>
          </button>
        </div>

        <div #box class="steps__box">
          <div #panels class="steps__panels">
            @for (panel of steps(); track panel; let index = $index) {
              <div
                class="steps__panel"
                [attr.data-place]="index < step() ? 'before' : index > step() ? 'after' : 'here'"
                [inert]="index !== step()"
              >
                <h2 #heading tabindex="-1" aria-describedby="{{ id }}-count">{{ panel.heading() }}</h2>
                <ng-container [ngTemplateOutlet]="panel.content" />
              </div>
            }
          </div>
        </div>

        <div class="steps__foot">
          <output class="steps__summary"><ng-content /></output>
          <button class="button button--primary">{{ action() }}</button>
        </div>
      </form>
    </final-modal>
  `,
  styleUrl: './steps-dialog.css',
  encapsulation: ViewEncapsulation.None,
})
export class StepsDialog {
  readonly open = model<boolean>()
  readonly step = model.required<number>()
  /** Names the dialog. */
  readonly title = input.required<string>()
  /** What the button that goes on says. */
  readonly action = input.required<string>()
  readonly next = output()
  readonly beforeOpen = output()
  readonly beforeClose = output<StoppableEvent>()

  private readonly app = inject(ApplicationRef)
  private readonly form = viewChild<ElementRef<HTMLFormElement>>('form')
  private readonly box = viewChild<ElementRef<HTMLElement>>('box')
  private readonly panels = viewChild<ElementRef<HTMLElement>>('panels')
  private readonly headings = viewChildren<ElementRef<HTMLElement>>('heading')
  private readonly heading = computed(() => this.headings()[this.step()]?.nativeElement)
  private movedAt = 0

  protected readonly id = `steps-${++count}`
  protected readonly steps = contentChildren(Step)
  protected readonly count = computed(() => this.steps().length - 1)
  protected readonly ended = computed(() => this.step() === this.count())
  protected readonly focusTrap = { initialFocus: () => this.heading()! }
  protected readonly showField = showField

  /** Where it is a sheet, it can be swiped away. The styles change at the same width. */
  protected readonly isSheet = signal(false)

  constructor() {
    const mounted = new AbortController()
    inject(DestroyRef).onDestroy(() => mounted.abort())
    afterNextRender(() => {
      followKeyboard(mounted.signal)

      const phone = matchMedia('(max-width: 40rem)')
      const follow = () => this.isSheet.set(phone.matches)
      follow()
      phone.addEventListener('change', follow, { signal: mounted.signal })
    })

    afterRenderEffect((onCleanup) => {
      const box = this.box()?.nativeElement
      const panels = this.panels()?.nativeElement
      if (box && panels)
        onCleanup(autoHeight(box, panels))
    })

    let last: HTMLElement | undefined
    afterRenderEffect(() => {
      const heading = this.heading()
      /** The first one gets the focus from the modal. Twice, and a quick visitor loses it again. */
      if (heading && last) {
        this.movedAt = performance.now()
        /** Not while the sheet still comes in from below: Safari would scroll the page around a frame to it. */
        heading.focus({ preventScroll: heading.getBoundingClientRect().top > innerHeight })
      }
      last = heading
    })

    /** Before anything in it hears of the press, which a listener in the template cannot do. */
    afterRenderEffect(() => {
      this.form()?.nativeElement.addEventListener('click', event => this.dropSecondPress(event), { capture: true })
    })
  }

  /** The second press of a double one was meant for the step before, not for what lies under the finger now. A key has no `detail`. */
  private dropSecondPress(event: MouseEvent) {
    if (event.detail && performance.now() - this.movedAt < 300) {
      event.preventDefault()
      event.stopPropagation()
    }
  }

  protected goBack() {
    this.step.set(this.step() - 1)
    /** At once: the second press of a double one has to find that it has moved. */
    this.app.tick()
  }

  /** Goes on, or to the first field in which the step found something wrong. */
  protected goOn(form: HTMLFormElement) {
    const from = this.step()
    this.next.emit()
    /** At once: the keyboard of a phone only comes for a focus that is part of the press. */
    this.app.tick()
    if (this.step() === from)
      form.querySelector<HTMLElement>('[data-place="here"] :is(input[aria-invalid="true"], [aria-invalid="true"] input:enabled)')?.focus()
  }
}
