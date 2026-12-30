import type { Artwork } from '../../art'
import type { Booking, Rate } from './booking'
import { artImage } from '../../art'
import { countTickets, formatDay, formatPeople, formatTickets } from './booking'

interface BookingTicketProps {
  booking: Booking
  rates: Rate[]
  work: Artwork
}

export function BookingTicket(props: BookingTicketProps) {
  return (
    <div class="ticket">
      <div class="ticket__paper">
        <div class="ticket__picture" style={{ background: props.work.color }}>
          <img src={artImage(props.work.slug, 1400)} alt={`A detail of ${props.work.title}`} />
        </div>
        <div class="ticket__stub">
          <span class="ticket__name">Atrium</span>
          <span class="muted">{formatTickets(countTickets(props.booking.tickets))}</span>
          <strong>{formatDay(props.booking.day, { weekday: 'short', day: 'numeric', month: 'long' })}</strong>
          <strong>{props.booking.time}</strong>
          <p>{props.booking.name}</p>
          <p class="muted">{formatPeople(props.booking.tickets, props.rates)}</p>
          <i class="ticket__code" />
        </div>
      </div>
    </div>
  )
}
