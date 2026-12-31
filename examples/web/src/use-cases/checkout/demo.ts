import type { FinalModalElement } from '@final-modal/web'
import type { Product } from './bag'
import { bag, countOf } from './bag'
import { makeBagPanel } from './bag-panel'
import bagHtml from './bag-panel.html?raw'
import { items, money } from './checkout'
import { address, cards, charge, products, shipping } from './data'
import html from './demo.html?raw'
import { makePaymentPanel } from './payment-panel'
import paymentHtml from './payment-panel.html?raw'
import { createProductPicture } from './product-picture'
import { makeSuccessPanel } from './success-panel'
import successHtml from './success-panel.html?raw'
import { setTexts } from './texts'
import './demo.css'

document.getElementById('app')!.innerHTML = html + bagHtml + paymentHtml + successHtml

const bagButton = document.querySelector('.shop__bag')!
let count = document.querySelector<HTMLElement>('.shop__count')!
const list = document.querySelector('.shop__products')!
const template = list.querySelector('template')!
const status = document.querySelector('.shop > [role="status"]')!
let timer: ReturnType<typeof setTimeout>

const addButtons = products.map((product) => {
  const item = document.importNode(template.content, true).firstElementChild!
  const button = item.querySelector('button')!
  item.prepend(createProductPicture(product))
  setTexts(item, { name: product.name, note: product.note, price: money(product.price) })
  button.addEventListener('click', () => {
    bag.add(product)
    setAdded(product)
    clearTimeout(timer)
    timer = setTimeout(setAdded, 1600)
  })
  list.append(item)
  return button
})

bag.subscribe(showCount)

const { show } = makeSuccessPanel(document.querySelector<FinalModalElement>('#success')!)
makeBagPanel(document.querySelector<FinalModalElement>('#bag')!, { shipping: shipping[0].price })
makePaymentPanel(document.querySelector<FinalModalElement>('#payment')!, { address, shipping, cards, charge, onPaid: show })

function setAdded(added?: Product) {
  addButtons.forEach((button, i) => {
    const isAdded = products[i] === added
    button.querySelector('i')!.hidden = !isAdded
    setTexts(button, { action: isAdded ? 'Added' : 'Add to bag' })
  })
  status.textContent = added ? `${added.name} added. ${items(countOf(bag.get()))} in the bag.` : ''
}

function showCount() {
  const total = countOf(bag.get())
  bagButton.ariaLabel = `Bag, ${total ? items(total) : 'empty'}`
  /** A new one, so that its animation starts again. */
  const next = count.cloneNode() as HTMLElement
  next.hidden = !total
  next.textContent = `${total}`
  count.replaceWith(next)
  count = next
}
