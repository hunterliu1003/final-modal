import type { ElementRef } from '@angular/core'
import type { Artwork } from '../../art'
import type { SheetPosition } from './sheet'
import { afterNextRender, afterRenderEffect, Component, computed, signal, untracked, viewChild, ViewEncapsulation } from '@angular/core'
import { collection, describe, focusOn, stops } from './data'
import { FloorPlan } from './floor-plan'
import { SnapSheet } from './snap-sheet'
import { WorkDetails } from './work-details'
import { WorkList } from './work-list'

@Component({
  selector: 'app-demo',
  imports: [FloorPlan, SnapSheet, WorkDetails, WorkList],
  template: `
    <div class="museum">
      <main #page class="museum__page" [inert]="open() && covered()" (keydown.escape)="back()">
        <header class="museum__bar">
          <span class="museum__name">Atrium</span>
          <h1>Ground floor</h1>
        </header>
        <app-floor-plan [room]="work()?.room ?? room()" [work]="work()" (chooseRoom)="showRoom($event)" (chooseWork)="showWork($event)" />
        @if (!open()) {
          <button #opener type="button" class="button button--primary museum__open" (click)="showSheet()">
            <i class="icon icon--list"></i> Show the works
          </button>
        }
      </main>

      <app-snap-sheet [(open)]="open" [(stop)]="stop" [stops]="stops" label="Works" (move)="onMove($event)" (esc)="back()">
        <div appSheetHeader class="works__header">
          <div aria-live="polite">
            <h2 #heading tabindex="-1" [class.work-title]="work()">{{ header().title }}</h2>
            <p class="muted">{{ header().line }}</p>
          </div>
          <button type="button" class="icon-button" [aria-label]="header().back" (click)="back()">
            <i class="icon icon--x"></i>
          </button>
        </div>
        @if (work(); as shown) {
          <!-- A list, for each work to get a picture of its own: the one before would stay until the next has loaded. -->
          @for (work of [shown]; track work.slug) {
            <app-work-details [work]="work" />
          }
        }
        @else {
          <app-work-list [groups]="groups()" (choose)="showWork($event)" />
        }
      </app-snap-sheet>
    </div>
  `,
  styleUrl: './demo.css',
  encapsulation: ViewEncapsulation.None,
})
export class Demo {
  private readonly page = viewChild.required<ElementRef<HTMLElement>>('page')
  private readonly opener = viewChild<ElementRef<HTMLElement>>('opener')
  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading')

  protected readonly stops = stops
  protected readonly open = signal(true)
  protected readonly stop = signal(0)
  /** On a phone the highest stop leaves nothing of the plan to use. */
  protected readonly covered = signal(false)

  protected readonly room = signal<string | undefined>(undefined)
  protected readonly work = signal<Artwork | undefined>(undefined)
  protected readonly header = computed(() => describe(this.room(), this.work()))
  protected readonly groups = computed(() => collection.filter(group => !this.room() || group.room === this.room()))

  constructor() {
    /** A server does not know how wide the screen is. */
    afterNextRender(() => this.stop.set(matchMedia('(min-width: 48rem)').matches ? 1 : 0))

    let shown: { open: boolean, room?: string, work?: Artwork } | undefined
    afterRenderEffect(() => {
      const before = shown
      shown = { open: this.open(), room: this.room(), work: this.work() }
      /** The sheet that the page begins with takes no focus. */
      if (before)
        untracked(() => this.moveFocus(before.work))
    })
  }

  /** The focus goes along with what the sheet shows, unless it is on the plan. */
  private moveFocus(left: Artwork | undefined) {
    if (this.page().nativeElement.contains(document.activeElement))
      return
    const row = left && !this.work() && document.getElementById(`work-${left.slug}`)
    if (!this.open())
      focusOn(this.opener()!.nativeElement)
    else if (row)
      focusOn(row)
    else if (document.activeElement === document.body)
      focusOn(this.heading().nativeElement)
  }

  protected onMove({ height, cover }: SheetPosition) {
    const { style } = this.page().nativeElement
    style.setProperty('--sheet', `${height}px`)
    style.setProperty('--cover', `${cover}`)
    this.covered.set(cover >= 1)
  }

  /** Next to as much of the plan as it needs. */
  protected showSheet() {
    this.open.set(true)
    this.stop.set(1)
  }

  protected showRoom(name: string) {
    this.room.set(name === this.room() && !this.work() ? undefined : name)
    this.work.set(undefined)
    this.showSheet()
  }

  protected showWork(work: Artwork) {
    this.work.set(work)
    /** The list to go back to has it, too. */
    if (this.room())
      this.room.set(work.room)
    if (!this.open() || this.covered() || this.stop() === 0)
      this.showSheet()
  }

  protected back() {
    if (!this.open())
      return
    if (this.work())
      this.work.set(undefined)
    else if (this.room())
      this.room.set(undefined)
    else
      this.open.set(false)
  }
}
