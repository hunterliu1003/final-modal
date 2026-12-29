import type { Product } from './bag'
import type { Address, Card, Order, Payment, Shipping } from './checkout'
import { artImage, artwork } from '../../art'
import { bag } from './bag'

function print(slug: string, name: string, frame: Product['frame'], size: string, price: number): Product {
  return { id: slug, name, note: `Framed print, ${size}`, price, kind: 'print', works: [artwork(slug)], frame }
}

export const products: Product[] = [
  print('great-wave', 'The Great Wave', 'oak', '40 × 30 cm', 5800),
  { id: 'william', name: 'William the hippo', note: 'Figurine, 10 cm long', price: 3200, kind: 'figurine', works: [artwork('hippo')] },
  print('sudden-shower', 'Sudden Shower', 'black', '30 × 40 cm', 5200),
  { id: 'postcards', name: 'Van Gogh postcards', note: 'Set of twelve', price: 1600, kind: 'cards', works: ['cypresses', 'irises', 'wheat-field-with-cypresses'].map(artwork) },
  print('irises-at-yatsuhashi', 'Irises at Yatsuhashi', 'black', '70 × 40 cm', 7400),
  print('dance-class', 'The Dance Class', 'oak', '40 × 45 cm', 5800),
  print('unicorn', 'The Unicorn', 'black', '30 × 40 cm', 5200),
  print('harvesters', 'The Harvesters', 'oak', '50 × 40 cm', 6400),
]

export const address: Address = { name: 'June Alder', street: '24 Linden Street', city: 'Dublin', postcode: 'D02 F4E2' }

function inDays(days: number) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  /** Nobody rings on a Sunday. */
  if (date.getDay() === 0)
    date.setDate(date.getDate() + 1)
  return date
}

export const shipping: Shipping[] = [
  { name: 'Standard', price: 600, arrives: inDays(5) },
  { name: 'Express', price: 1400, arrives: inDays(1) },
]

const DECLINED = '0002'

export const cards: Card[] = [
  { ending: '4242', hint: 'Goes through', image: artImage('irises') },
  { ending: DECLINED, hint: 'Is declined', image: artImage('great-wave') },
]

/** Stands for the server of the shop: it takes two seconds, and declines one of the cards. */
export async function charge(payment: Payment): Promise<Order> {
  await new Promise(resolve => setTimeout(resolve, 2000))
  if (payment.card.ending === DECLINED)
    throw new Error('This card was declined, and nothing was charged. Try the other one.')
  /** Here, and not once the page hears of it: somebody may have left the page meanwhile. */
  bag.clear()
  return { ...payment, number: `AT-${String(Date.now()).slice(-6)}` }
}
