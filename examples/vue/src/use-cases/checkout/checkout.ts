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
  arrives: Date
}

export interface Card {
  /** The last digits. */
  ending: string
  hint: string
  image: string
}

export interface Payment {
  address: Address
  shipping: Shipping
  card: Card
  /** In cents, with the shipping. */
  total: number
}

export interface Order extends Payment {
  number: string
  lines: readonly BagLine[]
}

const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

export const money = (cents: number) => dollars.format(cents / 100)
export const day = (date: Date, length: 'short' | 'long') => date.toLocaleDateString('en-US', { weekday: length, month: length, day: 'numeric' })
export const items = (count: number) => `${count} ${count === 1 ? 'item' : 'items'}`
