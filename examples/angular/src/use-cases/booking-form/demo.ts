import type { Booking } from './booking'
import { Component, computed, DestroyRef, inject, signal, twoWayBinding, ViewEncapsulation } from '@angular/core'
import { injectModal } from '@final-modal/angular'
import { artImage } from '../../art'
import { formatDay, formatPrice } from './booking'
import { BookingDialog } from './booking-dialog'
import { directions, formatOpening, openingOn, openings, rates, visitDays, work } from './data'

@Component({
  selector: 'app-demo',
  template: `
    <div class="visit">
      <header class="visit__bar">
        <span class="visit__name">Atrium</span>
        <span class="muted">Today: {{ formatOpening(today()) }}</span>
      </header>
      <main>
        <figure>
          <img class="visit__picture" [src]="image" [style.background]="work.color" alt="Harvesters cut the wheat and eat lunch under a tree, with hills and a bay behind them">
          <figcaption class="visit__label">
            <span class="work-title">{{ work.title }}</span>
            <span>{{ work.artist }}, {{ work.date }}</span>
            <span>{{ work.room }}</span>
          </figcaption>
        </figure>

        <div class="visit__body">
          <section class="visit__intro">
            <h1>Plan your visit</h1>
            <p>{{ greeting() }}</p>
            <button type="button" class="button button--primary" (click)="book()">{{ kept() ? 'Continue booking' : 'Book tickets' }}</button>
          </section>

          <section>
            <h2>Hours</h2>
            <dl class="visit__table">
              @for (opening of openings; track opening.label) {
                <div [aria-current]="opening === today() ? 'date' : undefined">
                  <dt>{{ opening.label }}</dt>
                  <dd>{{ formatOpening(opening) }}</dd>
                </div>
              }
            </dl>
          </section>

          <section>
            <h2>Getting here</h2>
            <dl class="visit__directions">
              @for (way of directions; track way.label) {
                <dt>{{ way.label }}</dt>
                <dd>{{ way.text }}</dd>
              }
            </dl>
          </section>

          <section>
            <h2>Tickets</h2>
            <dl class="visit__table">
              @for (rate of rates; track rate.id) {
                <div>
                  <dt>{{ rate.label }}</dt>
                  <dd>{{ formatPrice(rate.price) }}</dd>
                </div>
              }
            </dl>
          </section>
        </div>
      </main>
    </div>
  `,
  styleUrl: './demo.css',
  encapsulation: ViewEncapsulation.None,
})
export class Demo {
  protected readonly image = artImage(work.slug, 1400)
  protected readonly work = work
  protected readonly openings = openings
  protected readonly directions = directions
  protected readonly rates = rates
  protected readonly formatOpening = formatOpening
  protected readonly formatPrice = formatPrice

  private readonly now = signal(new Date())
  private readonly visit = signal<Booking | undefined>(undefined)
  protected readonly kept = signal(false)
  protected readonly today = computed(() => openingOn(this.now()))
  protected readonly greeting = computed(() => {
    const visit = this.visit()
    return visit ? `We expect you on ${formatDay(visit.day)} at ${visit.time}.` : 'Come in at the time you pick, and stay until we close.'
  })

  private readonly booking = injectModal({
    component: BookingDialog,
    /** What was entered stays while it is closed. */
    keepMounted: true,
    inputs: () => ({ days: visitDays(this.now()), rates, work }),
    outputs: {
      booked: booking => this.visit.set(booking),
    },
    bindings: [twoWayBinding('kept', this.kept)],
  })

  constructor() {
    /** Kept mounted, it does not go away with this page. */
    inject(DestroyRef).onDestroy(this.booking.destroy)
  }

  protected book() {
    /** The page may have been open since yesterday. */
    this.now.set(new Date())
    this.booking.open()
  }
}
