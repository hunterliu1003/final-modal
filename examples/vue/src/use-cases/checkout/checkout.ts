import type { BagLine } from './bag'

export interface Address {
  name: string
  street: string
  city: string
  postcode: string
}

export interface Shipping {
  name: string
  /** In cents. */
  price: number
  /** How long it takes. */
  days: number
}

export interface Card {
  /** The last digits. */
  ending: string
  hint: string
  image: string
}

export interface Payment {
  lines: readonly BagLine[]
  address: Address
  shipping: Shipping
  card: Card
  /** In cents, with the shipping. */
  total: number
}

export interface Order extends Payment {
  number: string
}

const euros = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'EUR' })

export const money = (cents: number) => euros.format(cents / 100)
export const items = (count: number) => `${count} ${count === 1 ? 'item' : 'items'}`

export function arrival({ days }: Shipping, length: 'short' | 'long') {
  const date = new Date()
  date.setDate(date.getDate() + days)
  /** Nobody rings on a Sunday. */
  if (date.getDay() === 0)
    date.setDate(date.getDate() + 1)
  return date.toLocaleDateString('en-US', { weekday: length, month: length, day: 'numeric' })
}
