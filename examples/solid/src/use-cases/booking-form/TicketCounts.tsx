import type { Rate, Tickets } from './booking'
import { createUniqueId, For } from 'solid-js'
import { canAdd, formatPrice, MOST_TICKETS } from './booking'

interface TicketCountsProps {
  rates: Rate[]
  tickets: Tickets
  onChange: (tickets: Tickets) => void
}

export function TicketCounts(props: TicketCountsProps) {
  const id = createUniqueId()

  function add(rate: string, count: number) {
    if (canAdd(props.tickets, rate, count))
      props.onChange({ ...props.tickets, [rate]: props.tickets[rate]! + count })
  }

  return (
    <>
      <div class="ticket-counts">
        <For each={props.rates}>
          {rate => (
            <div role="group" aria-labelledby={`${id}-${rate.id}`}>
              <span id={`${id}-${rate.id}`} class="ticket-counts__rate">
                <strong>{rate.label}</strong>
                <span class="muted">{rate.note ? `${formatPrice(rate.price)}, ${rate.note}` : formatPrice(rate.price)}</span>
              </span>
              {/** Not disabled, which would take the focus away from the button that was just pressed. */}
              <span class="ticket-counts__stepper">
                <button type="button" class="icon-button" aria-label={`Fewer ${rate.label}`} aria-disabled={canAdd(props.tickets, rate.id, -1) ? 'false' : 'true'} onClick={() => add(rate.id, -1)}>
                  <i class="icon icon--minus" />
                </button>
                <output>{props.tickets[rate.id]}</output>
                <button type="button" class="icon-button" aria-label={`More ${rate.label}`} aria-disabled={canAdd(props.tickets, rate.id, 1) ? 'false' : 'true'} onClick={() => add(rate.id, 1)}>
                  <i class="icon icon--plus" />
                </button>
              </span>
            </div>
          )}
        </For>
      </div>
      <p class="hint">{`Up to ${MOST_TICKETS} tickets at a time.`}</p>
    </>
  )
}
