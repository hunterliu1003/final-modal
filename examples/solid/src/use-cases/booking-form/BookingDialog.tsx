import type { StoppableEvent } from '@final-modal/solid'
import type { Artwork } from '../../art'
import type { Booking, Field, Rate, VisitDay } from './booking'
import { createMemo, createSignal, createStore, createUniqueId, reconcile, Show, snapshot, untrack } from 'solid-js'
import { countTickets, formatDay, formatPeople, formatTickets, formatTotal, isStarted, newBooking, problems } from './booking'
import { BookingTicket } from './BookingTicket'
import { KeepDialog } from './KeepDialog'
import { StepsDialog } from './StepsDialog'
import { TicketCounts } from './TicketCounts'
import { VisitTime } from './VisitTime'
import './booking-dialog.css'

interface BookingDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Whether there is a booking to go on with: otherwise it starts over each time it opens. */
  kept: boolean
  onKeptChange: (kept: boolean) => void
  days: VisitDay[]
  rates: Rate[]
  /** On the ticket. */
  work: Artwork
  onBooked: (booking: Booking) => void
}

const REVIEW = 3

/** The fields of each step. What is wrong with them only shows once the visitor has left them, or wants to go on. */
const fields: Field[][] = [['day', 'time'], [], ['name', 'email'], []]

export function BookingDialog(props: BookingDialogProps) {
  const id = createUniqueId()
  const [booking, setBooking] = createStore(untrack(() => newBooking(props.rates)))
  const [step, setStep] = createSignal(0)
  const booked = () => step() > REVIEW
  const tickets = () => formatTickets(countTickets(booking.tickets))

  const [checked, setChecked] = createSignal<Field[]>([])
  const wrong = createMemo(() => problems(booking, props.days))
  const problem = (field: Field) => checked().includes(field) ? wrong()[field] : undefined

  /** From the overview, each part leads straight back to it. */
  let reviewed = false

  const [asking, setAsking] = createSignal(false)
  /** What the visitor wants to do with an unfinished booking. */
  let answer: 'keep' | 'discard' | undefined

  function change(part: Partial<Omit<Booking, 'tickets'>>) {
    setBooking((draft) => {
      Object.assign(draft, part)
    })
  }

  function changeTickets(rate: string, count: number) {
    setBooking((draft) => {
      draft.tickets[rate] = count
    })
  }

  function next() {
    const target = reviewed && step() < REVIEW ? REVIEW : step() + 1
    const unfinished = fields.slice(0, target).findIndex(names => names.some(name => wrong()[name]))
    if (unfinished >= 0) {
      setChecked(checked => [...checked, ...fields[unfinished]!])
      setStep(unfinished)
      return
    }
    setStep(target)
    reviewed ||= target === REVIEW
    if (target > REVIEW)
      props.onBooked(snapshot(booking))
  }

  function start() {
    answer = undefined
    if (!props.kept) {
      setBooking(reconcile(newBooking(props.rates)))
      setStep(0)
      setChecked([])
      reviewed = false
    }
    /** Kept until its time was over. */
    else if (wrong().time) {
      change({ time: '' })
      setStep(0)
    }
  }

  function ask(event: StoppableEvent) {
    if (!answer && !booked() && isStarted(booking, props.rates)) {
      event.stop()
      setAsking(true)
      return
    }
    props.onKeptChange(answer === 'keep')
  }

  function leave(given: 'keep' | 'discard') {
    answer = given
    props.onOpenChange(false)
    setAsking(false)
  }

  /** An empty field can wait until the visitor wants to go on, and so can one that loses the focus to the question. */
  function leaveField(field: 'name' | 'email') {
    if (booking[field] && !asking())
      setChecked(checked => [...checked, field])
  }

  const steps = [
    {
      heading: 'When would you like to come?',
      content: () => (
        <VisitTime days={props.days} day={booking.day} time={booking.time} onChange={change} dayProblem={problem('day')} timeProblem={problem('time')} />
      ),
    },
    {
      heading: 'Who is coming?',
      content: () => <TicketCounts rates={props.rates} tickets={booking.tickets} onChange={changeTickets} />,
    },
    {
      heading: 'Your details',
      content: () => (
        <>
          <label class="field">
            <span>Name</span>
            <input
              autocomplete="name"
              aria-required="true"
              aria-invalid={problem('name') ? 'true' : 'false'}
              aria-describedby={`${id}-name`}
              value={booking.name}
              onInput={event => change({ name: event.currentTarget.value })}
              onBlur={() => leaveField('name')}
            />
          </label>
          <p id={`${id}-name`} class="hint" aria-live="polite">{problem('name') ?? 'We print it on the tickets.'}</p>
          <label class="field">
            <span>Email</span>
            <input
              type="email"
              autocomplete="email"
              aria-required="true"
              aria-invalid={problem('email') ? 'true' : 'false'}
              aria-describedby={`${id}-email`}
              value={booking.email}
              onInput={event => change({ email: event.currentTarget.value })}
              onBlur={() => leaveField('email')}
            />
          </label>
          <p id={`${id}-email`} class="hint" aria-live="polite">{problem('email') ?? 'We send the tickets here.'}</p>
        </>
      ),
    },
    {
      heading: 'Look it over',
      content: () => (
        <dl class="review">
          <div>
            <dt>When</dt>
            <dd>{`${formatDay(booking.day)}, ${booking.time}`}</dd>
            <dd><button type="button" class="button" aria-label="Change when" onClick={() => setStep(0)}>Change</button></dd>
          </div>
          <div>
            <dt>Who</dt>
            <dd>{formatPeople(booking.tickets, props.rates)}</dd>
            <dd><button type="button" class="button" aria-label="Change who" onClick={() => setStep(1)}>Change</button></dd>
          </div>
          <div>
            <dt>You</dt>
            <dd>
              {booking.name}
              <br />
              {booking.email}
            </dd>
            <dd><button type="button" class="button" aria-label="Change your details" onClick={() => setStep(2)}>Change</button></dd>
          </div>
        </dl>
      ),
    },
    {
      get heading() {
        return `See you on ${formatDay(booking.day)}`
      },
      content: () => (
        <>
          <p class="muted">{`We sent the tickets to ${booking.email}.`}</p>
          <BookingTicket booking={booking} rates={props.rates} work={props.work} />
        </>
      ),
    },
  ]

  return (
    <>
      <StepsDialog
        open={props.open}
        onOpenChange={props.onOpenChange}
        onBeforeOpen={start}
        onBeforeClose={ask}
        keepMounted={props.kept}
        title="Book tickets"
        steps={steps}
        step={step()}
        onStepChange={setStep}
        onNext={next}
        action={booked() ? 'Done' : step() === REVIEW ? `Book ${tickets()}` : 'Continue'}
        summary={(
          <Show when={step() > 0 && !booked()}>
            <strong>{formatTotal(booking.tickets, props.rates)}</strong>
            <span class="muted">{tickets()}</span>
          </Show>
        )}
      />

      <KeepDialog open={asking()} onOpenChange={setAsking} onKeep={() => leave('keep')} onDiscard={() => leave('discard')} />
    </>
  )
}
