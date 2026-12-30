<script lang="ts">
  import type { Rate, Tickets } from './booking'
  import { canAdd, formatPrice, MOST_TICKETS } from './booking'

  const { tickets = $bindable(), rates }: { tickets: Tickets, rates: Rate[] } = $props()

  const id = $props.id()

  function add(rate: string, count: number) {
    if (canAdd(tickets, rate, count))
      tickets[rate]! += count
  }
</script>

<div class="ticket-counts">
  {#each rates as { id: rate, label, note, price } (rate)}
    <div role="group" aria-labelledby="{id}-{rate}">
      <span id="{id}-{rate}" class="ticket-counts__rate">
        <strong>{label}</strong>
        <span class="muted">{formatPrice(price)}{note && `, ${note}`}</span>
      </span>
      <span class="ticket-counts__stepper">
        <!-- Not disabled, which would take the focus away from the button that was just pressed. -->
        <button type="button" class="icon-button" aria-label="Fewer {label}" aria-disabled={!canAdd(tickets, rate, -1)} onclick={() => add(rate, -1)}>
          <i class="icon icon--minus"></i>
        </button>
        <output>{tickets[rate]}</output>
        <button type="button" class="icon-button" aria-label="More {label}" aria-disabled={!canAdd(tickets, rate, 1)} onclick={() => add(rate, 1)}>
          <i class="icon icon--plus"></i>
        </button>
      </span>
    </div>
  {/each}
</div>
<p class="hint">Up to {MOST_TICKETS} tickets at a time.</p>
