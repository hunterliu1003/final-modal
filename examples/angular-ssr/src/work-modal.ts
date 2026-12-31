import type { Artwork } from './art'
import { Location } from '@angular/common'
import { afterRenderEffect, Component, computed, inject, linkedSignal, signal, ViewEncapsulation } from '@angular/core'
import { ActivatedRoute, Router } from '@angular/router'
import { FinalModal, FinalModalContent } from '@final-modal/angular'
import { Work } from './work'

/** How far the list has to scroll to show a work in the middle: not at all when some of it is in sight. */
function distanceTo(link: Element) {
  const { top, bottom } = link.getBoundingClientRect()
  return bottom < 0 || top > innerHeight ? (top + bottom - innerHeight) / 2 : 0
}

@Component({
  selector: 'app-work-modal',
  imports: [FinalModal, FinalModalContent, Work],
  host: {
    '(window:popstate)': 'swiped.set($event.hasUAVisualTransition)',
    '(document:keydown.arrowleft)': 'follow("prev")',
    '(document:keydown.arrowright)': 'follow("next")',
  },
  template: `
    <final-modal
      [(open)]="open"
      (openChange)="showList()"
      (opened)="swiped.set(false)"
      (closed)="swiped.set(false)"
      class="work-modal"
      overlayClass="work-modal__overlay"
      contentClass="work-modal__content"
      [contentTransition]="transition()"
      [overlayTransition]="transition()"
      [focusTrap]="focusTrap"
      aria-labelledby="work-title"
    >
      <ng-container *finalModalContent="let close">
        @let work = shown()!;
        <a [href]="location.prepareExternalUrl('/#' + work.slug)" class="icon-button work-modal__close" aria-label="Close" (click)="close(); $event.preventDefault()">
          <i class="icon icon--x"></i>
        </a>
        <article app-work [work]="work"></article>
      </ng-container>
    </final-modal>
  `,
  styleUrl: './artwork-page/work-modal.css',
  encapsulation: ViewEncapsulation.None,
})
export class WorkModal {
  private readonly router = inject(Router)
  private readonly route = inject(ActivatedRoute)
  protected readonly location = inject(Location)

  /** The work that the address names, in a route below the one of the list. */
  private readonly work = computed<Artwork | undefined>(() => {
    /** The snapshot is no signal, but there is a new one after each navigation. */
    this.router.lastSuccessfulNavigation()
    const { work } = this.route.snapshot.firstChild?.data ?? {}
    return work
  })

  /** Told to close, the modal leaves at once and does not wait for the browser to go back: a second Esc until then would go back twice. */
  protected readonly open = linkedSignal(() => !!this.work())
  /** The work that was open last: at `/` there is none any more, but the modal still has to leave with one. */
  protected readonly shown = linkedSignal<Artwork | undefined, Artwork | undefined>({
    source: this.work,
    computation: (work, last) => work ?? last?.value,
  })

  /** After a swipe back, a phone shows the list before the router knows: the modal must not leave a second time. */
  protected readonly swiped = signal(false)
  protected readonly transition = computed(() => this.swiped() ? undefined : 'work-modal')

  /** How long the history was when the work was opened. */
  private entries = 0

  protected readonly focusTrap = {
    /** The page works before its script does: the focus of a visitor who is in it already stays where it is. */
    initialFocus: () => document.activeElement?.closest('.work-modal') ? undefined : '.work',
    preventScroll: true,
    setReturnFocus: (previous: HTMLElement | SVGElement) => this.linkInList() ?? previous,
  }

  constructor() {
    afterRenderEffect(() => {
      if (this.open())
        this.entries = history.length
    })
    /**
     * The list keeps its place, unless the work is out of sight there: after paging, or when the visit started with the modal.
     * Not at once: on the way back, the browser puts the list where it was only after the router has answered, and Firefox still does so in the next frame.
     */
    afterRenderEffect((onCleanup) => {
      const link = !this.work() && this.linkInList()
      if (!link || !distanceTo(link))
        return
      let frame = requestAnimationFrame(() => frame = requestAnimationFrame(() => window.scrollBy(0, distanceTo(link))))
      onCleanup(() => cancelAnimationFrame(frame))
    })
  }

  private linkInList() {
    const work = this.shown()
    return work && document.getElementById(work.slug)?.querySelector('a')
  }

  /**
   * Goes back when the modal was opened from the list, so that Forward opens it again. Otherwise the list takes the place of the work,
   * also when more has happened since: a frame shares its history with the page around it, and Back would undo what was done there.
   */
  protected showList() {
    const state = this.location.getState() as { fromList?: boolean } | null
    if (state?.fromList && history.length === this.entries)
      /** `Location` also counts the steps of the page around a frame, `navigation` does not. Some browsers from before 2026 have no `navigation`. */
      (window.navigation ?? this.location).back()
    else
      void this.router.navigateByUrl('/', { replaceUrl: true })
  }

  protected follow(rel: 'prev' | 'next') {
    if (this.open())
      document.querySelector<HTMLElement>(`.work-modal a[rel=${rel}]`)?.click()
  }
}
