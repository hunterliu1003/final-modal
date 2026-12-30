import type { Rate, Tickets } from './booking'
import { useId } from 'react'
import { canAdd, formatPrice, MOST_TICKETS } from './booking'

interface TicketCountsProps {
  rates: Rate[]
  tickets: Tickets
  onChange: (tickets: Tickets) => void
}

export function TicketCounts({ rates, tickets, onChange }: TicketCountsProps) {
  const id = useId()

  function add(rate: string, count: number) {
    if (canAdd(tickets, rate, count))
      onChange({ ...tickets, [rate]: tickets[rate]! + count })
  }

  return (
    <>
      <div className="ticket-counts">
        {rates.map(({ id: rate, label, note, price }) => (
          <div key={rate} role="group" aria-labelledby={`${id}-${rate}`}>
            <span id={`${id}-${rate}`} className="ticket-counts__rate">
              <strong>{label}</strong>
              <span className="muted">{note ? `${formatPrice(price)}, ${note}` : formatPrice(price)}</span>
            </span>
            {/** Not disabled, which would take the focus away from the button that was just pressed. */}
            <span className="ticket-counts__stepper">
              <button type="button" className="icon-button" aria-label={`Fewer ${label}`} aria-disabled={!canAdd(tickets, rate, -1)} onClick={() => add(rate, -1)}>
                <i className="icon icon--minus" />
              </button>
              <output>{tickets[rate]}</output>
              <button type="button" className="icon-button" aria-label={`More ${label}`} aria-disabled={!canAdd(tickets, rate, 1)} onClick={() => add(rate, 1)}>
                <i className="icon icon--plus" />
              </button>
            </span>
          </div>
        ))}
      </div>
      <p className="hint">{`Up to ${MOST_TICKETS} tickets at a time.`}</p>
    </>
  )
}
