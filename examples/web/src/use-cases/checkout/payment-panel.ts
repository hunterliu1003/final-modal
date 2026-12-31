import type { FinalModalElement } from '@final-modal/web'
import type { BagLine } from './bag'
import type { Address, Card, Order, Payment, Shipping } from './checkout'
import { showField } from '../../lib/show-field'
import { bag, subtotalOf } from './bag'
import { arrival, money } from './checkout'
import { makePanel } from './panel'
import { setTexts } from './texts'
import './checkout.css'

interface PaymentPanelOptions {
  /** The fields have the names of its parts. */
  address: Address
  /** The radio buttons are in the same order, and have the name of each as their value. */
  shipping: Shipping[]
  /** The radio buttons have the ending of each as their value. */
  cards: Card[]
  /** Rejects with what to tell when the card is declined. */
  charge: (payment: Payment) => Promise<Order>
  onPaid: (order: Order) => void
}

export function makePaymentPanel(panel: FinalModalElement, { address, shipping, cards, charge, onPaid }: PaymentPanelOptions) {
  const form = panel.querySelector('form')!
  const fieldsets = form.querySelectorAll('fieldset')
  const prices = form.querySelectorAll('[name="shipping"] ~ span + span')
  const arrivals = form.querySelectorAll('[name="shipping"] ~ small')
  const alert = form.querySelector('[role="alert"]')!
  const payButton = panel.querySelector<HTMLElement>('[type="submit"]')!
  const spinner = payButton.querySelector('i')!

  /** As they are when it opens: the bag is empty before this panel has left. */
  let lines: readonly BagLine[]
  let paying = false

  makePanel(panel, { isBusy: () => paying })

  /** What a reset goes back to. */
  for (const [name, value] of Object.entries(address))
    form.querySelector<HTMLInputElement>(`[name="${name}"]`)!.defaultValue = value
  prices.forEach((element, i) => element.textContent = money(shipping[i].price))

  panel.addEventListener('beforeopen', () => {
    lines = bag.get()
    arrivals.forEach((element, i) => element.textContent = `By ${arrival(shipping[i], 'short')}`)
    render()
  })
  /** The form stays in the page, and starts over. */
  panel.addEventListener('closed', () => {
    form.reset()
    alert.textContent = ''
  })

  form.addEventListener('focusin', showField)
  form.addEventListener('change', ({ target }) => {
    const field = target as HTMLInputElement
    /** Blanks are no address: after this, the browser finds the field empty. */
    field.value = field.value.trim()
    if (field.name === 'card')
      alert.textContent = ''
    render()
  })
  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    if (paying)
      return
    /** Before the fields are disabled: a form leaves those out. */
    const payment = getPayment()
    /** What gets disabled loses the focus, and a screen reader its place. */
    payButton.focus()
    alert.textContent = ''
    setPaying(true)
    try {
      onPaid(await charge(payment))
    }
    catch (error) {
      alert.textContent = (error as Error).message
      alert.scrollIntoView({ block: 'nearest' })
    }
    finally {
      setPaying(false)
    }
  })

  function setPaying(next: boolean) {
    paying = next
    render()
  }

  function getPayment(): Payment {
    const { name, street, city, postcode, ...chosen } = Object.fromEntries(new FormData(form)) as Record<string, string>
    const speed = shipping.find(({ name }) => name === chosen.shipping)!
    return {
      lines,
      address: { name, street, city, postcode },
      shipping: speed,
      card: cards.find(({ ending }) => ending === chosen.card)!,
      total: subtotalOf(lines) + speed.price,
    }
  }

  function render() {
    /** Meanwhile everything in the form is disabled, and a keyboard scrolls it by the form itself. */
    fieldsets.forEach(fieldset => fieldset.disabled = paying)
    form.tabIndex = paying ? 0 : -1
    payButton.ariaDisabled = `${paying}`
    spinner.hidden = !paying
    setTexts(panel, {
      pay: paying ? 'Paying' : `Pay ${money(getPayment().total)}`,
      status: paying ? 'Paying. One moment, please.' : '',
    })
  }
}
