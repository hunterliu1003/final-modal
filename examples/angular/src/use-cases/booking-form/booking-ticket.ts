import type { Artwork } from '../../art'
import type { Booking, Rate } from './booking'
import { Component, computed, input } from '@angular/core'
import { artImage } from '../../art'
import { countTickets, formatDay, formatPeople, formatTickets } from './booking'

@Component({
  selector: 'app-booking-ticket',
  host: { class: 'ticket', style: 'display: block' },
  template: `
    <div class="ticket__paper">
      <div class="ticket__picture" [style.background]="work().color">
        <img [src]="image()" alt="A detail of {{ work().title }}">
      </div>
      <div class="ticket__stub">
        <span class="ticket__name">Atrium</span>
        <span class="muted">{{ tickets() }}</span>
        <strong>{{ day() }}</strong>
        <strong>{{ booking().time }}</strong>
        <p>{{ booking().name }}</p>
        <p class="muted">{{ people() }}</p>
        <i class="ticket__code"></i>
      </div>
    </div>
  `,
})
export class BookingTicket {
  readonly booking = input.required<Booking>()
  readonly rates = input.required<Rate[]>()
  readonly work = input.required<Artwork>()

  protected readonly image = computed(() => artImage(this.work().slug, 1400))
  protected readonly tickets = computed(() => formatTickets(countTickets(this.booking().tickets)))
  protected readonly day = computed(() => formatDay(this.booking().day, { weekday: 'short', day: 'numeric', month: 'long' }))
  protected readonly people = computed(() => formatPeople(this.booking().tickets, this.rates()))
}
