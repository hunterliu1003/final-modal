import type { Artwork } from '../../art'
import type { Booking, Rate } from './booking'
import { artImage } from '../../art'
import { countTickets, formatDay, formatPeople, formatTickets } from './booking'

interface BookingTicketProps {
  booking: Booking
  rates: Rate[]
  work: Artwork
}

export function BookingTicket({ booking, rates, work }: BookingTicketProps) {
  return (
    <div className="ticket">
      <div className="ticket__paper">
        <div className="ticket__picture" style={{ background: work.color }}>
          <img src={artImage(work.slug, 1400)} alt={`A detail of ${work.title}`} />
        </div>
        <div className="ticket__stub">
          <span className="ticket__name">Atrium</span>
          <span className="muted">{formatTickets(countTickets(booking.tickets))}</span>
          <strong>{formatDay(booking.day, { weekday: 'short', day: 'numeric', month: 'long' })}</strong>
          <strong>{booking.time}</strong>
          <p>{booking.name}</p>
          <p className="muted">{formatPeople(booking.tickets, rates)}</p>
          <i className="ticket__code" />
        </div>
      </div>
    </div>
  )
}
