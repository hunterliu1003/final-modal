import type { Rate, VisitDay } from './booking'
import { artwork } from '../../art'

export const work = artwork('harvesters')

export const rates: Rate[] = [
  { id: 'adult', label: 'Adults', price: 18, count: people => people === 1 ? '1 adult' : `${people} adults` },
  { id: 'young', label: '18 to 25', note: 'with an ID', price: 9, count: people => `${people} aged 18 to 25` },
  { id: 'child', label: 'Under 18', price: 0, count: people => `${people} under 18` },
]

/** `days` as a Date counts them, from Sunday on. */
export const openings = [
  { label: 'Monday', days: [1] },
  { label: 'Tuesday to Thursday', days: [2, 3, 4], from: 10, to: 18 },
  { label: 'Friday', days: [5], from: 10, to: 21 },
  { label: 'Saturday and Sunday', days: [6, 0], from: 10, to: 18 },
]

export function openingOn(date: Date) {
  return openings.find(({ days }) => days.includes(date.getDay()))!
}

export function formatOpening({ from, to }: { from?: number, to?: number }) {
  return from ? `${from}:00 to ${to}:00` : 'Closed'
}

export const directions = [
  { label: 'By metro', text: 'Line 2 to Museum Square, then three minutes on foot.' },
  { label: 'By bicycle', text: 'Racks at the south entrance, on Linden Street.' },
  { label: 'Without steps', text: 'The garden entrance has a ramp, and lifts go to every floor.' },
]

/** Stands in for the booking system: the times that are full, one day after another. */
const full = [[11, 14], [], [15], [12], [10, 16]]

/**
 * The next two weeks, with a time every hour until the last one lets people in. By the clock of the visitor, so that the demo
 * has times for today wherever it is opened: a real museum goes by its own.
 */
export function visitDays(now: Date): VisitDay[] {
  return Array.from({ length: 14 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + index)
    const { from = 0, to = 0 } = openingOn(date)
    const first = index ? from : Math.max(from, now.getHours() + 1)
    return {
      id: [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(part => `${part}`.padStart(2, '0')).join('-'),
      times: Array.from({ length: Math.max(0, to - first) }, (_, hour) => first + hour)
        .map(hour => ({ id: `${hour}:00`, full: full[date.getDate() % full.length]!.includes(hour) })),
    }
  })
}
