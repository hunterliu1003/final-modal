import type { Rate, Tickets } from './booking'
import { Component, input, model } from '@angular/core'
import { canAdd, formatPrice, MOST_TICKETS } from './booking'

let count = 0

@Component({
  selector: 'app-ticket-counts',
  host: { style: 'display: contents' },
  template: `
    <div class="ticket-counts">
      @for (rate of rates(); track rate.id) {
        <div role="group" aria-labelledby="{{ id }}-{{ rate.id }}">
          <span id="{{ id }}-{{ rate.id }}" class="ticket-counts__rate">
            <strong>{{ rate.label }}</strong>
            <span class="muted">{{ formatPrice(rate.price) }}{{ rate.note && ', ' + rate.note }}</span>
          </span>
          <span class="ticket-counts__stepper">
            <!-- Not disabled, which would take the focus away from the button that was just pressed. -->
            <button type="button" class="icon-button" aria-label="Fewer {{ rate.label }}" [aria-disabled]="!canAdd(tickets(), rate.id, -1)" (click)="add(rate.id, -1)">
              <i class="icon icon--minus"></i>
            </button>
            <output>{{ tickets()[rate.id] }}</output>
            <button type="button" class="icon-button" aria-label="More {{ rate.label }}" [aria-disabled]="!canAdd(tickets(), rate.id, 1)" (click)="add(rate.id, 1)">
              <i class="icon icon--plus"></i>
            </button>
          </span>
        </div>
      }
    </div>
    <p class="hint">Up to {{ mostTickets }} tickets at a time.</p>
  `,
})
export class TicketCounts {
  readonly rates = input.required<Rate[]>()
  readonly tickets = model.required<Tickets>()

  protected readonly id = `rates-${++count}`
  protected readonly mostTickets = MOST_TICKETS
  protected readonly canAdd = canAdd
  protected readonly formatPrice = formatPrice

  protected add(rate: string, count: number) {
    if (canAdd(this.tickets(), rate, count))
      this.tickets.update(tickets => ({ ...tickets, [rate]: tickets[rate] + count }))
  }
}
