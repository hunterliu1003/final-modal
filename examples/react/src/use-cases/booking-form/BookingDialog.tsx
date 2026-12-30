import type { StoppableEvent } from '@final-modal/react'
import type { Artwork } from '../../art'
import type { Booking, Field, Rate, VisitDay } from './booking'
import { useId, useState } from 'react'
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

/** What was entered is in here, not in the modal, and stays while that is closed. */
export function BookingDialog({ open, onOpenChange, kept, onKeptChange, days, rates, work, onBooked }: BookingDialogProps) {
  const id = useId()
  const [booking, setBooking] = useState(() => newBooking(rates))
  const [step, setStep] = useState(0)
  const [checked, setChecked] = useState(() => new Set<Field>())
  /** From the overview, each part leads straight back to it. */
  const [reviewed, setReviewed] = useState(false)
  const [asking, setAsking] = useState(false)
  /** What the visitor wants to do with an unfinished booking. */
  const [answer, setAnswer] = useState<'keep' | 'discard'>()

  const booked = step > REVIEW
  const tickets = formatTickets(countTickets(booking.tickets))
  const wrong = problems(booking, days)
  const problem = (field: Field) => checked.has(field) ? wrong[field] : undefined

  function change(part: Partial<Booking>) {
    setBooking(booking => ({ ...booking, ...part }))
  }

  function next() {
    const target = reviewed && step < REVIEW ? REVIEW : step + 1
    const unfinished = fields.slice(0, target).findIndex(names => names.some(name => wrong[name]))
    if (unfinished >= 0) {
      setChecked(new Set([...checked, ...fields[unfinished]!]))
      setStep(unfinished)
      return
    }
    setStep(target)
    setReviewed(reviewed || target === REVIEW)
    if (target > REVIEW)
      onBooked(booking)
  }

  function start() {
    setAnswer(undefined)
    if (!kept) {
      setBooking(newBooking(rates))
      setStep(0)
      setChecked(new Set())
      setReviewed(false)
    }
    /** Kept until its time was over. */
    else if (wrong.time) {
      change({ time: '' })
      setStep(0)
    }
  }

  function ask(event: StoppableEvent) {
    if (!answer && !booked && isStarted(booking, rates)) {
      event.stop()
      setAsking(true)
      return
    }
    onKeptChange(answer === 'keep')
  }

  function leave(given: 'keep' | 'discard') {
    setAnswer(given)
    setAsking(false)
    onOpenChange(false)
  }

  /** An empty field can wait until the visitor wants to go on, and so can one that loses the focus to the question. */
  function leaveField(field: 'name' | 'email') {
    if (booking[field] && !asking)
      setChecked(new Set([...checked, field]))
  }

  const review = [
    { part: 'When', entered: `${formatDay(booking.day)}, ${booking.time}`, label: 'Change when' },
    { part: 'Who', entered: formatPeople(booking.tickets, rates), label: 'Change who' },
    {
      part: 'You',
      entered: (
        <>
          {booking.name}
          <br />
          {booking.email}
        </>
      ),
      label: 'Change your details',
    },
  ]

  const steps = [
    {
      heading: 'When would you like to come?',
      content: <VisitTime days={days} day={booking.day} time={booking.time} onChange={change} dayProblem={problem('day')} timeProblem={problem('time')} />,
    },
    {
      heading: 'Who is coming?',
      content: <TicketCounts rates={rates} tickets={booking.tickets} onChange={tickets => change({ tickets })} />,
    },
    {
      heading: 'Your details',
      content: (
        <>
          <label className="field">
            <span>Name</span>
            <input
              autoComplete="name"
              aria-required="true"
              aria-invalid={!!problem('name')}
              aria-describedby={`${id}-name`}
              value={booking.name}
              onChange={event => change({ name: event.target.value })}
              onBlur={() => leaveField('name')}
            />
          </label>
          <p id={`${id}-name`} className="hint" aria-live="polite">{problem('name') ?? 'We print it on the tickets.'}</p>
          <label className="field">
            <span>Email</span>
            <input
              type="email"
              autoComplete="email"
              aria-required="true"
              aria-invalid={!!problem('email')}
              aria-describedby={`${id}-email`}
              value={booking.email}
              onChange={event => change({ email: event.target.value })}
              onBlur={() => leaveField('email')}
            />
          </label>
          <p id={`${id}-email`} className="hint" aria-live="polite">{problem('email') ?? 'We send the tickets here.'}</p>
        </>
      ),
    },
    {
      heading: 'Look it over',
      content: (
        <dl className="review">
          {review.map(({ part, entered, label }, index) => (
            <div key={part}>
              <dt>{part}</dt>
              <dd>{entered}</dd>
              <dd><button type="button" className="button" aria-label={label} onClick={() => setStep(index)}>Change</button></dd>
            </div>
          ))}
        </dl>
      ),
    },
    {
      heading: `See you on ${formatDay(booking.day)}`,
      content: (
        <>
          <p className="muted">{`We sent the tickets to ${booking.email}.`}</p>
          <BookingTicket booking={booking} rates={rates} work={work} />
        </>
      ),
    },
  ]

  return (
    <>
      <StepsDialog
        open={open}
        onOpenChange={onOpenChange}
        onBeforeOpen={start}
        onBeforeClose={ask}
        title="Book tickets"
        steps={steps}
        step={step}
        onStepChange={setStep}
        onNext={next}
        action={booked ? 'Done' : step === REVIEW ? `Book ${tickets}` : 'Continue'}
        summary={step > 0 && !booked && (
          <>
            <strong>{formatTotal(booking.tickets, rates)}</strong>
            <span className="muted">{tickets}</span>
          </>
        )}
      />
      <KeepDialog open={asking} onOpenChange={setAsking} onKeep={() => leave('keep')} onDiscard={() => leave('discard')} />
    </>
  )
}
