import type { ElementRef } from '@angular/core'
import type { FocusTrapOptions, TransitionOptions } from '@final-modal/angular'
import type { SheetPosition, SheetStop } from './sheet'
import { afterRenderEffect, Component, input, model, output, signal, untracked, viewChild, ViewEncapsulation } from '@angular/core'
import { FinalModal, FinalModalContent } from '@final-modal/angular'
import { createSheet } from './sheet'

const steps: Record<string, number> = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, Home: -Infinity, End: Infinity }

/** What is marked with `appSheetHeader` shows at every stop. The rest is in a list that scrolls. */
@Component({
  selector: 'app-snap-sheet',
  imports: [FinalModal, FinalModalContent],
  host: { '(document:keydown.escape)': 'onEsc($event)' },
  template: `
    <final-modal
      [(open)]="open"
      contentClass="sheet__panel"
      [contentTransition]="transition"
      [background]="covers() ? 'non-interactive' : 'interactive'"
      [clickToClose]="false"
      [escToClose]="false"
      [focusTrap]="covers() && trap"
      [lockScroll]="false"
      hideOverlay
      [aria-label]="label()"
      (clickOutside)="go(stop() - 1)"
    >
      <ng-container *finalModalContent>
        <div #header class="sheet__header">
          <button
            type="button"
            class="sheet__handle"
            role="slider"
            aria-label="Height"
            aria-orientation="vertical"
            aria-valuemin="0"
            [aria-valuemax]="stops().length - 1"
            [aria-valuenow]="stop()"
            [aria-valuetext]="stops()[stop()].label"
            (click)="stop.set((stop() + 1) % stops().length)"
            (keydown)="onKeydown($event)"
          ></button>
          <ng-content select="[appSheetHeader]" />
        </div>
        <div #list class="sheet__list" tabindex="0" (focusin)="onFocusin($event)">
          <ng-content />
        </div>
      </ng-container>
    </final-modal>
  `,
  styleUrl: './snap-sheet.css',
  encapsulation: ViewEncapsulation.None,
})
export class SnapSheet {
  readonly open = model<boolean>()
  /** The place of the current stop in `stops`. */
  readonly stop = model.required<number>()
  /** From the lowest to the highest one. */
  readonly stops = input.required<SheetStop[]>()
  readonly label = input.required<string>()
  /** In every frame in which it moves. */
  readonly move = output<SheetPosition>()
  /** Esc was pressed in it. What that does is up to the page. */
  readonly esc = output()

  private readonly header = viewChild<ElementRef<HTMLElement>>('header')
  private readonly list = viewChild<ElementRef<HTMLElement>>('list')
  private sheet?: ReturnType<typeof createSheet>

  /** The sheet takes over from the page while it is all the way up, unless there is room beside it. */
  protected readonly covers = signal(false)
  /** Keeps the Tab key inside. A drag to the top moves no focus, and the page decides where it goes after closing. */
  protected readonly trap: FocusTrapOptions = { initialFocus: false, returnFocusOnDeactivate: false }

  protected readonly transition: TransitionOptions = {
    onEnter: (_, done) => this.sheet!.open(this.stop(), done),
    onLeave: (_, done) => this.sheet!.close(done),
  }

  constructor() {
    afterRenderEffect((onCleanup) => {
      const header = this.header()?.nativeElement
      const list = this.list()?.nativeElement
      if (!header || !list)
        return
      const sheet = this.sheet = createSheet({
        panel: header.parentElement!,
        header,
        list,
        stops: untracked(this.stops),
        move: (position) => {
          this.covers.set(position.cover >= 1)
          this.move.emit(position)
        },
        settle: stop => this.stop.set(stop),
        close: () => this.open.set(false),
      })
      /** One that a server has rendered open does not enter. */
      sheet.open(untracked(this.stop), () => {})
      onCleanup(() => {
        sheet.destroy()
        this.sheet = undefined
      })
    })

    afterRenderEffect(() => {
      const stop = this.stop()
      this.sheet?.moveTo(stop)
    })
  }

  protected go(stop: number) {
    this.stop.set(Math.min(Math.max(stop, 0), this.stops().length - 1))
  }

  protected onKeydown(event: KeyboardEvent) {
    const step = steps[event.key]
    if (!step || event.altKey || event.ctrlKey || event.metaKey)
      return
    event.preventDefault()
    this.go(this.stop() + step)
  }

  /** What the keyboard has reached has to show. */
  protected onFocusin({ target }: FocusEvent) {
    if ((target as Element).matches(':focus-visible'))
      this.go(Math.max(this.stop(), 1))
  }

  protected onEsc({ target }: Event) {
    if (this.header()?.nativeElement.parentElement!.contains(target as Node))
      this.esc.emit()
  }
}
