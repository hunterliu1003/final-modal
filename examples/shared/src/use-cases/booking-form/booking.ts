export interface VisitDay {
  /** 2026-06-13 */
  id: string
  /** None when the museum is closed. */
  times: { id: string, full: boolean }[]
}

export interface Rate {
  id: string
  label: string
  /** Who it is for, when that needs a word. */
  note?: string
  price: number
  /** How many of them, in words: 2 adults. */
  count: (people: number) => string
}

/** How many of each rate, by its id. */
export type Tickets = Record<string, number>

export interface Booking {
  day: string
  /** 11:00 */
  time: string
  tickets: Tickets
  name: string
  email: string
}

export type Field = 'day' | 'time' | 'name' | 'email'

/** Larger groups book by phone. */
export const MOST_TICKETS = 8

export function newBooking(rates: Rate[]): Booking {
  return {
    day: '',
    time: '',
    tickets: Object.fromEntries(rates.map(({ id }, index) => [id, index ? 0 : 1])),
    name: '',
    email: '',
  }
}

/** Whether there is anything to lose. */
export function isStarted(booking: Booking, rates: Rate[]) {
  return JSON.stringify(booking) !== JSON.stringify(newBooking(rates))
}

/** None for a day that is over, as for one on which the museum is closed. */
export function timesOn(day: string, days: VisitDay[]) {
  return days.find(({ id }) => id === day)?.times ?? []
}

/** What is still missing, by field. */
export function problems({ day, time, name, email }: Booking, days: VisitDay[]): Partial<Record<Field, string>> {
  const times = timesOn(day, days)
  return {
    ...!times.length && { day: 'Pick a day.' },
    ...!times.some(({ id, full }) => id === time && !full) && { time: 'Pick a time.' },
    ...!name.trim() && { name: 'Enter your name.' },
    ...!/^[^\s@]+@[^\s@.]+\.[^\s@]+$/.test(email.trim()) && { email: 'Enter an email address like ada@example.com.' },
  }
}

export function countTickets(tickets: Tickets) {
  return Object.values(tickets).reduce((sum, count) => sum + count, 0)
}

/** A visit has at least one ticket, and never less than none of a rate. */
export function canAdd(tickets: Tickets, rate: string, count: number) {
  const total = countTickets(tickets) + count
  return tickets[rate]! + count >= 0 && total >= 1 && total <= MOST_TICKETS
}

export function formatTickets(count: number) {
  return count === 1 ? '1 ticket' : `${count} tickets`
}

/** 2 adults, 1 under 18 */
export function formatPeople(tickets: Tickets, rates: Rate[]) {
  return rates.filter(({ id }) => tickets[id]).map(({ id, count }) => count(tickets[id]!)).join(', ')
}

export function formatTotal(tickets: Tickets, rates: Rate[]) {
  return formatPrice(rates.reduce((sum, { id, price }) => sum + price * tickets[id]!, 0))
}

export function formatPrice(price: number) {
  return price
    ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'EUR', maximumFractionDigits: Number.isInteger(price) ? 0 : 2 }).format(price)
    : 'Free'
}

/** At noon: a date without a time is midnight in Greenwich, and so the day before in New York. */
const atNoon = (day: string) => new Date(`${day}T12:00`)

export function formatDay(day: string, parts: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' }) {
  return day && new Intl.DateTimeFormat('en-US', parts).format(atNoon(day))
}

/** June 12 – 25 */
export function formatDays(from: string, to: string) {
  return new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'long' }).formatRange(atNoon(from), atNoon(to))
}
