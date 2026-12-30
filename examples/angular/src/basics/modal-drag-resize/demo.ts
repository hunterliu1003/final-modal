import type { ElementRef } from '@angular/core'
import { afterRenderEffect, ApplicationRef, Component, computed, inject, signal, viewChild, ViewEncapsulation } from '@angular/core'
import { FinalModal } from '@final-modal/angular'
import { makeMovable } from './movable'

const works = [
  { title: 'Irises at Yatsuhashi', image: 'art/irises-at-yatsuhashi-1400.webp' },
  { title: 'Wheat Field with Cypresses', image: 'art/wheat-field-with-cypresses-1400.webp' },
  { title: 'The Harvesters', image: 'art/harvesters-1400.webp' },
]

@Component({
  selector: 'app-demo',
  imports: [FinalModal],
  template: `
    <main class="stage">
      <img class="work" [src]="work().image" alt="">
      <h1 class="work-title">{{ work().title }}</h1>
      <div class="work__buttons">
        <button #opener type="button" class="button" [aria-pressed]="open()" (click)="open.set(!open())">
          <i class="icon icon--sticky-note"></i>Notes
        </button>
        <button type="button" class="button" (click)="index.set(index() + 1)">Next work</button>
      </div>
    </main>

    <!-- Without a focus trap, the focus is yours to move. -->
    <final-modal
      [(open)]="open"
      keepMounted
      background="interactive"
      [focusTrap]="false"
      [lockScroll]="false"
      hideOverlay
      contentClass="notes__content"
      contentTransition="notes"
      [contentStyle]="{ '--x': place().x + 'px', '--y': place().y + 'px' }"
      aria-label="Notes"
      (opened)="field.focus()"
      (closed)="opener.focus()"
    >
      <!-- Without a tabindex, Safari gives a button that is pressed no focus. The arrow keys need it. -->
      <button #bar type="button" tabindex="0" class="notes__bar" aria-label="Notes, move with the arrow keys">Notes</button>
      <button type="button" class="icon-button" aria-label="Close" (click)="open.set(false)">
        <i class="icon icon--x"></i>
      </button>
      <textarea #field aria-label="Your notes" placeholder="What do you see?" [value]="notes()" (input)="notes.set(field.value)"></textarea>
    </final-modal>
  `,
  styleUrl: './notes-window.css',
  encapsulation: ViewEncapsulation.None,
})
export class Demo {
  private readonly app = inject(ApplicationRef)
  private readonly bar = viewChild.required<ElementRef<HTMLButtonElement>>('bar')
  protected readonly index = signal(0)
  protected readonly work = computed(() => works[this.index() % works.length])
  protected readonly open = signal(false)
  protected readonly place = signal({ x: 24, y: 24 })
  protected readonly notes = signal('')

  constructor() {
    afterRenderEffect(onCleanup => onCleanup(makeMovable(this.bar().nativeElement, (place) => {
      this.place.set(place)
      /** At once: the next key looks up in the page where the window is. */
      this.app.tick()
    })))
  }
}
