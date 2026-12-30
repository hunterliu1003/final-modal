<script lang="ts">
  import type { StoppableEvent } from '@final-modal/svelte'
  import type { Artwork } from '../../art'
  import type { Booking, Field, Rate, VisitDay } from './booking'
  import { untrack } from 'svelte'
  import { SvelteSet } from 'svelte/reactivity'
  import { countTickets, formatDay, formatPeople, formatTickets, formatTotal, isStarted, newBooking, problems } from './booking'
  import BookingTicket from './BookingTicket.svelte'
  import KeepDialog from './KeepDialog.svelte'
  import StepsDialog from './StepsDialog.svelte'
  import TicketCounts from './TicketCounts.svelte'
  import VisitTime from './VisitTime.svelte'
  import './booking-dialog.css'

  let { open = $bindable(), kept = $bindable(), days, rates, work, onBooked }: {
    open: boolean
    /** Whether there is a booking to go on with: otherwise it starts over each time it opens. */
    kept: boolean
    days: VisitDay[]
    rates: Rate[]
    /** On the ticket. */
    work: Artwork
    onBooked: (booking: Booking) => void
  } = $props()

  const id = $props.id()
  let booking = $state(untrack(() => newBooking(rates)))
  let step = $state(0)
  const steps = $derived([
    { heading: 'When would you like to come?', content: when },
    { heading: 'Who is coming?', content: who },
    { heading: 'Your details', content: details },
    { heading: 'Look it over', content: review },
    { heading: `See you on ${formatDay(booking.day)}`, content: ticket },
  ])
  const REVIEW = 3
  const booked = $derived(step > REVIEW)

  /** The fields of each step. What is wrong with them only shows once the visitor has left them, or wants to go on. */
  const fields: Field[][] = [['day', 'time'], [], ['name', 'email'], []]
  const checked = new SvelteSet<Field>()
  const wrong = $derived(problems(booking, days))
  const problem = (field: Field) => checked.has(field) ? wrong[field] : undefined

  /** From the overview, each part leads straight back to it. */
  let reviewed = false

  let asking = $state(false)
  /** What the visitor wants to do with an unfinished booking. */
  let answer: 'keep' | 'discard' | undefined

  function next() {
    const target = reviewed && step < REVIEW ? REVIEW : step + 1
    const unfinished = fields.slice(0, target).findIndex(names => names.some(name => wrong[name]))
    if (unfinished >= 0) {
      fields[unfinished]!.forEach(name => checked.add(name))
      step = unfinished
      return
    }
    step = target
    reviewed ||= target === REVIEW
    if (booked)
      onBooked($state.snapshot(booking))
  }

  function start() {
    answer = undefined
    if (!kept) {
      booking = newBooking(rates)
      checked.clear()
      reviewed = false
    }
    /** Also for a booking that was kept until its time was over. */
    if (wrong.time) {
      booking.time = ''
      step = 0
    }
  }

  function ask(event: StoppableEvent) {
    if (!answer && !booked && isStarted(booking, rates)) {
      event.stop()
      asking = true
      return
    }
    kept = answer === 'keep'
  }

  function leave(given: 'keep' | 'discard') {
    answer = given
    open = false
    asking = false
  }

  /** An empty field can wait until the visitor wants to go on, and so can one that loses the focus to the question. */
  function leaveField(field: 'name' | 'email') {
    if (booking[field] && !asking)
      checked.add(field)
  }
</script>

<StepsDialog
  bind:open
  bind:step
  keepMounted={kept}
  title="Book tickets"
  {steps}
  action={booked ? 'Done' : step === REVIEW ? `Book ${formatTickets(countTickets(booking.tickets))}` : 'Continue'}
  onBeforeOpen={start}
  onBeforeClose={ask}
  onNext={next}
>
  {#snippet summary()}
    {#if step && !booked}
      <strong>{formatTotal(booking.tickets, rates)}</strong>
      <span class="muted">{formatTickets(countTickets(booking.tickets))}</span>
    {/if}
  {/snippet}
</StepsDialog>

<KeepDialog bind:open={asking} onKeep={() => leave('keep')} onDiscard={() => leave('discard')} />

{#snippet when()}
  <VisitTime bind:day={booking.day} bind:time={booking.time} {days} dayProblem={problem('day')} timeProblem={problem('time')} />
{/snippet}

{#snippet who()}
  <TicketCounts bind:tickets={booking.tickets} {rates} />
{/snippet}

{#snippet details()}
  <label class="field">
    <span>Name</span>
    <input bind:value={booking.name} autocomplete="name" aria-required="true" aria-invalid={!!problem('name')} aria-describedby="{id}-name" onblur={() => leaveField('name')}>
  </label>
  <p id="{id}-name" class="hint" aria-live="polite">{problem('name') ?? 'We print it on the tickets.'}</p>
  <label class="field">
    <span>Email</span>
    <input bind:value={booking.email} type="email" autocomplete="email" aria-required="true" aria-invalid={!!problem('email')} aria-describedby="{id}-email" onblur={() => leaveField('email')}>
  </label>
  <p id="{id}-email" class="hint" aria-live="polite">{problem('email') ?? 'We send the tickets here.'}</p>
{/snippet}

{#snippet review()}
  <dl class="review">
    <div>
      <dt>When</dt>
      <dd>{formatDay(booking.day)}, {booking.time}</dd>
      <dd><button type="button" class="button" aria-label="Change when" onclick={() => step = 0}>Change</button></dd>
    </div>
    <div>
      <dt>Who</dt>
      <dd>{formatPeople(booking.tickets, rates)}</dd>
      <dd><button type="button" class="button" aria-label="Change who" onclick={() => step = 1}>Change</button></dd>
    </div>
    <div>
      <dt>You</dt>
      <dd>{booking.name}<br>{booking.email}</dd>
      <dd><button type="button" class="button" aria-label="Change your details" onclick={() => step = 2}>Change</button></dd>
    </div>
  </dl>
{/snippet}

{#snippet ticket()}
  <p class="muted">We sent the tickets to {booking.email}.</p>
  <BookingTicket {booking} {rates} {work} />
{/snippet}
