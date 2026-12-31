import type { FinalModalElement } from '@final-modal/web'
import type { Product } from './bag'
import { bag, countOf, subtotalOf } from './bag'
import { items, money } from './checkout'
import { collapse } from './motion'
import { makePanel } from './panel'
import { createProductPicture } from './product-picture'
import { setTexts } from './texts'
import './checkout.css'

interface BagPanelOptions {
  /** In cents. */
  shipping: number
}

export function makeBagPanel(panel: FinalModalElement, { shipping }: BagPanelOptions) {
  const list = panel.querySelector<HTMLElement>('.bag__lines')!
  const template = panel.querySelector('template')!
  const empty = panel.querySelector<HTMLElement>('.bag__empty')!
  const footer = panel.querySelector<HTMLElement>('.panel__footer')!

  /** The elements stay while their product is in the bag, and the button that was pressed keeps the focus. */
  const elements = new Map<Product, HTMLElement>()
  /** The line folds before it leaves the bag. Until then nobody checks out, and a double click does not take the next line along. */
  let removing = false

  makePanel(panel)
  render()
  bag.subscribe(render)
  footer.querySelector('button')!.addEventListener('click', event => removing && event.preventDefault())

  function render() {
    const lines = bag.get()
    const subtotal = subtotalOf(lines)

    for (const [product, element] of elements) {
      if (!lines.some(line => line.product === product)) {
        element.remove()
        elements.delete(product)
      }
    }
    for (const { product, quantity } of lines) {
      const element = elements.get(product) ?? addLine(product)
      element.querySelector('button')!.ariaDisabled = `${quantity === 1}`
      setTexts(element, { quantity: `${quantity}`, price: money(product.price * quantity) })
    }

    list.hidden = footer.hidden = !lines.length
    empty.hidden = !!lines.length
    setTexts(panel, {
      subtotal: money(subtotal),
      shipping: money(shipping),
      total: money(subtotal + shipping),
      status: lines.length ? `${items(countOf(lines))}, ${money(subtotal)}` : 'Your bag is empty.',
    })
  }

  function addLine(product: Product) {
    const element = document.importNode(template.content, true).firstElementChild as HTMLElement
    const [less, more, removeButton] = element.querySelectorAll('button')
    element.prepend(createProductPicture(product))
    setTexts(element, { name: product.name, note: product.note })
    element.querySelector('.stepper')!.ariaLabel = `Quantity of ${product.name}`
    removeButton.ariaLabel = `Remove ${product.name}`
    less.addEventListener('click', () => add(product, -1))
    more.addEventListener('click', () => add(product, 1))
    removeButton.addEventListener('click', () => remove(product, element))
    elements.set(product, element)
    list.append(element)
    return element
  }

  function add(product: Product, count: number) {
    const { quantity } = bag.get().find(line => line.product === product)!
    if (quantity + count > 0)
      bag.setQuantity(product, quantity + count)
  }

  async function remove(product: Product, line: HTMLElement) {
    if (removing)
      return
    removing = true
    const neighbor = line.nextElementSibling ?? line.previousElementSibling
    /** The focus would leave the panel together with the button. */
    neighbor?.querySelector<HTMLElement>('.bag__remove')!.focus()
    await collapse(line)
    removing = false
    bag.setQuantity(product, 0)
    if (!neighbor)
      empty.querySelector('button')!.focus()
  }
}
