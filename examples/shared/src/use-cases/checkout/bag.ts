import type { Artwork } from '../../art'

export interface Product {
  id: string
  name: string
  note: string
  /** In cents. */
  price: number
  kind: 'print' | 'figurine' | 'cards'
  works: Artwork[]
  /** Of a print. */
  frame?: 'oak' | 'black'
}

export interface BagLine {
  product: Product
  quantity: number
}

let lines: readonly BagLine[] = []
const listeners = new Set<() => void>()

function set(next: readonly BagLine[]) {
  lines = next
  listeners.forEach(listener => listener())
}

/** What is in the bag, for any framework: each change makes a new array, and calls those who subscribed. */
export const bag = {
  get: () => lines,

  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },

  add(product: Product) {
    const line = lines.find(line => line.product === product)
    if (line)
      bag.setQuantity(product, line.quantity + 1)
    else
      set([...lines, { product, quantity: 1 }])
  },

  /** With none left, the product is out of the bag. */
  setQuantity(product: Product, quantity: number) {
    set(lines
      .map(line => line.product === product ? { product, quantity } : line)
      .filter(({ quantity }) => quantity > 0))
  },

  clear: () => set([]),
}

export const countOf = (lines: readonly BagLine[]) => lines.reduce((sum, { quantity }) => sum + quantity, 0)
export const subtotalOf = (lines: readonly BagLine[]) => lines.reduce((sum, { product, quantity }) => sum + product.price * quantity, 0)
