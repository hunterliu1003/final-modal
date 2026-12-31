import type { StoppableEvent } from '@final-modal/angular'
import type { Artwork } from '../../art'
import type { Booking, Field, Rate, VisitDay } from './booking'
import { Component, computed, input, linkedSignal, model, output, signal, ViewEncapsulation } from '@angular/core'
import { injectModal } from '@final-modal/angular'
import { countTickets, formatDay, formatPeople, formatTickets, formatTotal, isStarted, newBooking, problems } from './booking'
import { BookingTicket } from './booking-ticket'
import { KeepDialog } from './keep-dialog'
import { Step, StepsDialog } from './steps-dialog'
import { TicketCounts } from './ticket-counts'
import { VisitTime } from './visit-time'

const REVIEW = 3

/** The fields of each step. What is wrong with them only shows once the visitor has left them, or wants to go on. */
const fields: Field[][] = [['day', 'time'], [], ['name', 'email'], []]

let count = 0

@Component({
  selector: 'app-booking-dialog',
  imports: [BookingTicket, Step, StepsDialog, TicketCounts, VisitTime],
  template: `
    <app-steps-dialog
      [(open)]="open"
      [(step)]="step"
      title="Book tickets"
      [action]="action()"
      (beforeOpen)="start()"
      (beforeClose)="ask($event)"
      (next)="next()"
    >
      <ng-template appStep="When would you like to come?">
        <app-visit-time
          [days]="days()"
          [day]="booking().day"
          [time]="booking().time"
          [dayProblem]="problem('day')"
          [timeProblem]="problem('time')"
          (dayChange)="change({ day: $event })"
          (timeChange)="change({ time: $event })"
        />
      </ng-template>

      <ng-template appStep="Who is coming?">
        <app-ticket-counts [rates]="rates()" [tickets]="booking().tickets" (ticketsChange)="change({ tickets: $event })" />
      </ng-template>

      <ng-template appStep="Your details">
        <label class="field">
          <span>Name</span>
          <input
            autocomplete="name"
            aria-required="true"
            [aria-invalid]="!!problem('name')"
            aria-describedby="{{ id }}-name"
            [value]="booking().name"
            (input)="change({ name: $event.target.value })"
            (blur)="leaveField('name')"
          >
        </label>
        <p id="{{ id }}-name" class="hint" aria-live="polite">{{ problem('name') ?? 'We print it on the tickets.' }}</p>
        <label class="field">
          <span>Email</span>
          <input
            type="email"
            autocomplete="email"
            aria-required="true"
            [aria-invalid]="!!problem('email')"
            aria-describedby="{{ id }}-email"
            [value]="booking().email"
            (input)="change({ email: $event.target.value })"
            (blur)="leaveField('email')"
          >
        </label>
        <p id="{{ id }}-email" class="hint" aria-live="polite">{{ problem('email') ?? 'We send the tickets here.' }}</p>
      </ng-template>

      <ng-template appStep="Look it over">
        <dl class="review">
          <div>
            <dt>When</dt>
            <dd>{{ day() }}, {{ booking().time }}</dd>
            <dd><button type="button" class="button" aria-label="Change when" (click)="step.set(0)">Change</button></dd>
          </div>
          <div>
            <dt>Who</dt>
            <dd>{{ people() }}</dd>
            <dd><button type="button" class="button" aria-label="Change who" (click)="step.set(1)">Change</button></dd>
          </div>
          <div>
            <dt>You</dt>
            <dd>{{ booking().name }}<br>{{ booking().email }}</dd>
            <dd><button type="button" class="button" aria-label="Change your details" (click)="step.set(2)">Change</button></dd>
          </div>
        </dl>
      </ng-template>

      <ng-template appStep="See you on {{ day() }}">
        <p class="muted">We sent the tickets to {{ booking().email }}.</p>
        <app-booking-ticket [booking]="booking()" [rates]="rates()" [work]="work()" />
      </ng-template>

      @if (step() && !ended()) {
        <strong>{{ total() }}</strong>
        <span class="muted">{{ tickets() }}</span>
      }
    </app-steps-dialog>
  `,
  styleUrl: './booking-dialog.css',
  encapsulation: ViewEncapsulation.None,
})
export class BookingDialog {
  readonly open = model<boolean>()
  /** Whether there is a booking to go on with: otherwise it starts over each time it opens. */
  readonly kept = model.required<boolean>()
  readonly days = input.required<VisitDay[]>()
  readonly rates = input.required<Rate[]>()
  /** On the ticket. */
  readonly work = input.required<Artwork>()
  readonly booked = output<Booking>()

  protected readonly id = `booking-${++count}`
  protected readonly step = signal(0)
  protected readonly ended = computed(() => this.step() > REVIEW)
  /** New rates change what it costs, not what was entered. */
  protected readonly booking = linkedSignal<Rate[], Booking>({
    source: this.rates,
    computation: (rates, last) => last?.value ?? newBooking(rates),
  })

  protected readonly day = computed(() => formatDay(this.booking().day))
  protected readonly tickets = computed(() => formatTickets(countTickets(this.booking().tickets)))
  protected readonly people = computed(() => formatPeople(this.booking().tickets, this.rates()))
  protected readonly total = computed(() => formatTotal(this.booking().tickets, this.rates()))
  protected readonly action = computed(() => this.ended() ? 'Done' : this.step() === REVIEW ? `Book ${this.tickets()}` : 'Continue')

  private readonly checked = signal<Field[]>([])
  private readonly wrong = computed(() => problems(this.booking(), this.days()))

  /** From the overview, each part leads straight back to it. */
  private reviewed = false

  /** What the visitor wants to do with an unfinished booking. */
  private answer?: 'keep' | 'discard'
  private readonly question = injectModal({
    component: KeepDialog,
    outputs: {
      keep: () => this.leave('keep'),
      discard: () => this.leave('discard'),
    },
  })

  protected problem(field: Field) {
    return this.checked().includes(field) ? this.wrong()[field] : undefined
  }

  protected change(part: Partial<Booking>) {
    this.booking.update(booking => ({ ...booking, ...part }))
  }

  protected next() {
    const target = this.reviewed && this.step() < REVIEW ? REVIEW : this.step() + 1
    const unfinished = fields.slice(0, target).findIndex(names => names.some(name => this.wrong()[name]))
    if (unfinished >= 0) {
      this.checked.update(checked => [...checked, ...fields[unfinished]])
      this.step.set(unfinished)
      return
    }
    this.step.set(target)
    this.reviewed ||= target === REVIEW
    if (this.ended())
      this.booked.emit(this.booking())
  }

  protected start() {
    this.answer = undefined
    if (!this.kept()) {
      this.booking.set(newBooking(this.rates()))
      this.checked.set([])
      this.reviewed = false
    }
    /** Also for a booking that was kept until its time was over. */
    if (this.wrong().time) {
      this.change({ time: '' })
      this.step.set(0)
    }
  }

  protected ask(event: StoppableEvent) {
    if (!this.answer && !this.ended() && isStarted(this.booking(), this.rates())) {
      event.stop()
      this.question.open()
      return
    }
    this.kept.set(this.answer === 'keep')
  }

  private leave(answer: 'keep' | 'discard') {
    this.answer = answer
    this.open.set(false)
  }

  /** An empty field can wait until the visitor wants to go on, and so can one that loses the focus to the question. */
  protected leaveField(field: 'name' | 'email') {
    if (this.booking()[field] && this.question.status() === 'closed')
      this.checked.update(checked => [...checked, field])
  }
}
