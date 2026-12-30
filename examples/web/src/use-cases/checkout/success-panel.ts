import type { FinalModalElement } from '@final-modal/web'
import type { Order } from './checkout'
import { modals } from '@final-modal/web'
import { arrival, money } from './checkout'
import { makePanel } from './panel'
import { createProductPicture } from './product-picture'
import { setTexts } from './texts'
import './checkout.css'

export function makeSuccessPanel(panel: FinalModalElement) {
  const wall = panel.querySelector('.success__wall')!
  const totals = panel.querySelector('.totals')!
  const template = totals.querySelector('template')!
  /** The shipping and the total, below the lines. */
  const sums = [...totals.querySelectorAll('dt, dd')]

  makePanel(panel)
  /** However this panel is closed, the checkout is over, and the panels below go with it. */
  panel.addEventListener('beforeclose', modals.closeAll)

  return {
    show({ number, address, lines, shipping, total }: Order) {
      setTexts(panel, {
        number,
        firstName: address.name.split(' ')[0],
        street: address.street,
        day: arrival(shipping, 'long'),
        shipping: shipping.name,
        shippingPrice: money(shipping.price),
        total: money(total),
      })
      wall.replaceChildren(...lines.map(({ product }) => createProductPicture(product)))
      totals.replaceChildren(...lines.map(({ product, quantity }) => {
        const line = document.importNode(template.content, true)
        setTexts(line, {
          quantity: quantity > 1 ? `${quantity} × ` : '',
          name: product.name,
          price: money(product.price * quantity),
        })
        return line
      }), ...sums)
      panel.show()
    },
  }
}
