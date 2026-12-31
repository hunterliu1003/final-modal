import type { FinalModalElement } from '@final-modal/web'
import type { Booking, Field, Rate, VisitDay } from './booking'
import { canAdd, countTickets, formatDay, formatDays, formatPeople, formatPrice, formatTickets, formatTotal, isStarted, newBooking, problems, timesOn } from './booking'
import { makeStepsDialog } from './steps-dialog'
import './booking-dialog.css'

interface BookingDialogOptions {
  rates: Rate[]
  /** Asked for each time it opens. */
  getDays: () => VisitDay[]
  onBooked: (booking: Booking) => void
  /** Whether there is a booking to go on with: otherwise it starts over the next time it opens. */
  onKept: (kept: boolean) => void
}

const REVIEW = 3

/** The fields of each step. What is wrong with them only shows once the visitor has left them, or wants to go on. */
const fields: Field[][] = [['day', 'time'], [], ['name', 'email'], []]

/** Only what is new: a screen reader says every change of a live region. */
function write(element: Element, text: string) {
  if (element.textContent !== text)
    element.textContent = text
}

export function makeBookingDialog(dialog: FinalModalElement, { rates, getDays, onBooked, onKept }: BookingDialogOptions) {
  const question = document.querySelector<FinalModalElement>('#keep-booking')!
  const form = dialog.querySelector('form')!
  const dayList = form.querySelector('.visit-time__days')!
  const dayTemplate = dayList.querySelector('template')!
  const timeList = form.querySelector('.visit-time__times')!
  const timeTemplate = timeList.querySelector('template')!
  const timeGroup = timeList.closest('fieldset')!
  const rows = form.querySelectorAll<HTMLElement>('[data-rate]')
  const textFields = form.querySelectorAll<HTMLInputElement>('.field input')
  const summary = form.querySelectorAll<HTMLElement>('.steps__summary > *')
  const action = form.querySelector('.steps__foot button')!

  let days: VisitDay[]
  let booking: Booking
  let step = 0
  let kept = false
  /** From the overview, each part leads straight back to it. */
  let reviewed = false
  /** What the visitor wants to do with an unfinished booking. */
  let answer: 'keep' | 'discard' | undefined
  const checked = new Set<Field>()

  const { goTo } = makeStepsDialog(dialog, {
    onNext: next,
    onStep(current) {
      step = current
      render()
    },
  })

  dialog.addEventListener('beforeopen', () => {
    answer = undefined
    days = getDays()
    if (!kept) {
      booking = newBooking(rates)
      checked.clear()
      reviewed = false
      textFields.forEach(field => field.value = '')
    }
    showDays()
    showTimes()
    render()
    /** Also for a booking that was kept until its time was over. */
    if (!booking.time)
      goTo(0)
  })

  dialog.addEventListener('beforeclose', (event) => {
    if (!answer && step <= REVIEW && isStarted(booking, rates)) {
      event.preventDefault()
      question.show()
      return
    }
    kept = answer === 'keep'
    onKept(kept)
  })

  function leave(given: 'keep' | 'discard') {
    answer = given
    dialog.close()
    question.close()
  }

  const [keep, , discard] = question.querySelectorAll('button')
  keep.addEventListener('click', () => leave('keep'))
  discard.addEventListener('click', () => leave('discard'))

  form.addEventListener('input', ({ target }) => {
    const { name, value } = target as HTMLInputElement
    booking[name as Field] = value
    if (name === 'day')
      showTimes()
    render()
  })

  for (const field of textFields) {
    /** An empty field can wait until the visitor wants to go on, and so can one that loses the focus to the question. */
    field.addEventListener('blur', () => {
      if (field.value && question.status === 'closed') {
        checked.add(field.name as Field)
        render()
      }
    })
  }

  for (const row of rows) {
    const rate = row.dataset.rate!
    const { price, note } = rates.find(({ id }) => id === rate)!
    const [fewer, more] = row.querySelectorAll('button')
    row.querySelector('.muted')!.textContent = [formatPrice(price), note].filter(Boolean).join(', ')
    fewer.addEventListener('click', () => add(rate, -1))
    more.addEventListener('click', () => add(rate, 1))
  }

  function add(rate: string, count: number) {
    if (canAdd(booking.tickets, rate, count)) {
      booking.tickets[rate] += count
      render()
    }
  }

  form.querySelectorAll('.review button').forEach((change, index) => change.addEventListener('click', () => goTo(index)))

  function next() {
    const target = reviewed && step < REVIEW ? REVIEW : step + 1
    const wrong = problems(booking, days)
    const unfinished = fields.slice(0, target).findIndex(names => names.some(name => wrong[name]))
    if (unfinished >= 0) {
      fields[unfinished].forEach(name => checked.add(name))
      render()
      goTo(unfinished)
      return
    }
    goTo(target)
    reviewed ||= target === REVIEW
    if (target > REVIEW)
      onBooked(booking)
  }

  function showDays() {
    dayList.replaceChildren(...days.map(({ id, times }) => {
      const option = document.importNode(dayTemplate.content, true)
      const input = option.querySelector('input')!
      input.value = id
      input.checked = id === booking.day
      input.disabled = !times.length
      input.ariaLabel = formatDay(id) + (times.length ? '' : ', closed')
      option.querySelector('span')!.textContent = formatDay(id, { weekday: 'short' })
      option.querySelector('strong')!.textContent = formatDay(id, { day: 'numeric' })
      return option
    }))
  }

  function showTimes() {
    const times = timesOn(booking.day, days)
    /** Another day keeps the time, unless it is full. */
    if (!times.some(({ id, full }) => id === booking.time && !full))
      booking.time = ''
    timeList.replaceChildren(...times.map(({ id, full }) => {
      const option = document.importNode(timeTemplate.content, true)
      const input = option.querySelector('input')!
      input.value = id
      input.checked = id === booking.time
      input.disabled = full
      option.querySelector('span')!.textContent = id
      option.querySelector('small')!.hidden = !full
      return option
    }))
    timeGroup.hidden = !times.length
  }

  function render() {
    const { day, time, tickets, name, email } = booking
    const booked = step > REVIEW

    /** Each goes into the elements that have its name in `data-text`. */
    const texts: Record<string, string> = {
      days: formatDays(days[0].id, days.at(-1)!.id),
      day: formatDay(day),
      shortDay: formatDay(day, { weekday: 'short', day: 'numeric', month: 'long' }),
      time,
      name,
      email,
      people: formatPeople(tickets, rates),
      tickets: formatTickets(countTickets(tickets)),
      total: formatTotal(tickets, rates),
    }
    for (const element of form.querySelectorAll<HTMLElement>('[data-text]'))
      write(element, texts[element.dataset.text!])

    for (const row of rows) {
      const rate = row.dataset.rate!
      const [fewer, more] = row.querySelectorAll('button')
      fewer.ariaDisabled = `${!canAdd(tickets, rate, -1)}`
      more.ariaDisabled = `${!canAdd(tickets, rate, 1)}`
      write(row.querySelector('output')!, `${tickets[rate]}`)
    }

    const wrong = problems(booking, days)
    const hints: [Field, string][] = [
      ['day', timeGroup.hidden ? 'Pick a day to see its times.' : ''],
      ['time', ''],
      ['name', 'We print it on the tickets.'],
      ['email', 'We send the tickets here.'],
    ]
    for (const [field, hint] of hints) {
      const problem = checked.has(field) ? wrong[field] : undefined
      const line = form.querySelector<HTMLElement>(`#booking-${field}`)!
      write(line, problem ?? hint)
      line.hidden = !line.textContent
      form.querySelector(`[aria-describedby="${line.id}"]`)!.ariaInvalid = `${!!problem}`
    }

    summary.forEach(part => part.hidden = !step || booked)
    write(action, booked ? 'Done' : step === REVIEW ? `Book ${texts.tickets}` : 'Continue')
  }
}
