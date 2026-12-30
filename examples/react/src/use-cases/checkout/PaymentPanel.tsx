import type { SubmitEvent } from 'react'
import type { BagLine } from './bag'
import type { Address, Card, Order, Payment, Shipping } from './checkout'
import { useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { showField } from '../../lib/show-field'
import { subtotalOf } from './bag'
import { arrival, money } from './checkout'
import { Panel } from './Panel'
import './checkout.css'

interface PaymentPanelProps {
  lines: readonly BagLine[]
  address: Address
  shipping: Shipping[]
  cards: Card[]
  /** Rejects with what to tell when the card is declined. */
  charge: (payment: Payment) => Promise<Order>
  onPaid: (order: Order) => void
}

export function PaymentPanel({ lines, address, shipping, cards, charge, onPaid }: PaymentPanelProps) {
  const id = useId()
  const payButton = useRef<HTMLButtonElement>(null)
  const alert = useRef<HTMLParagraphElement>(null)

  const [speed, setSpeed] = useState(shipping[0]!)
  const [card, setCard] = useState(cards[0]!)
  /** As they are when it opens: the bag is empty before this panel has left. */
  const [bought] = useState(lines)
  const total = subtotalOf(bought) + speed.price

  /** Meanwhile everything in the form is disabled, and a keyboard scrolls it by the form itself. */
  const [paying, setPaying] = useState(false)
  const [problem, setProblem] = useState('')

  async function pay(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (paying)
      return
    const entered = new FormData(event.currentTarget)
    const text = (name: keyof Address) => String(entered.get(name)).trim()
    /** What gets disabled loses the focus, and the panel would not hear Esc any more. */
    payButton.current!.focus()
    setPaying(true)
    setProblem('')
    try {
      const order = await charge({
        lines: bought,
        address: { name: text('name'), street: text('street'), city: text('city'), postcode: text('postcode') },
        shipping: speed,
        card,
        total,
      })
      /** Somebody may have left the page meanwhile, and the order must not open over the next one. */
      if (payButton.current)
        onPaid(order)
    }
    catch (error) {
      flushSync(() => setProblem((error as Error).message))
      alert.current?.scrollIntoView({ block: 'nearest' })
    }
    finally {
      setPaying(false)
    }
  }

  return (
    <Panel
      title="Payment"
      busy={paying}
      status={paying ? 'Paying. One moment, please.' : ''}
      footer={(
        <>
          <button ref={payButton} type="submit" form={id} className="button button--primary" aria-disabled={paying}>
            {paying
              ? (
                  <>
                    <i className="payment__spinner" />
                    Paying
                  </>
                )
              : `Pay ${money(total)}`}
          </button>
          <p className="payment__demo">Demo: nothing is charged</p>
        </>
      )}
    >
      <form id={id} className="payment" tabIndex={paying ? 0 : -1} onSubmit={pay} onFocus={showField}>
        <fieldset disabled={paying}>
          <legend>Send to</legend>
          <div className="payment__fields">
            <label className="field payment__wide">
              <span>Name</span>
              <input name="name" required pattern=".*\S.*" autoComplete="name" defaultValue={address.name} />
            </label>
            <label className="field payment__wide">
              <span>Street</span>
              <input name="street" required pattern=".*\S.*" autoComplete="address-line1" defaultValue={address.street} />
            </label>
            <label className="field">
              <span>City</span>
              <input name="city" required pattern=".*\S.*" autoComplete="address-level2" defaultValue={address.city} />
            </label>
            <label className="field">
              <span>Postcode</span>
              <input name="postcode" required pattern=".*\S.*" autoComplete="postal-code" defaultValue={address.postcode} />
            </label>
          </div>
        </fieldset>

        <fieldset disabled={paying}>
          <legend>Shipping</legend>
          <div className="payment__fields">
            {shipping.map(option => (
              <label key={option.name} className="choice">
                <input type="radio" name={`${id}-shipping`} checked={option.name === speed.name} onChange={() => setSpeed(option)} />
                <span>{option.name}</span>
                <span>{money(option.price)}</span>
                <small>{`By ${arrival(option, 'short')}`}</small>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset disabled={paying}>
          <legend>Pay with</legend>
          <div className="payment__fields">
            {cards.map(option => (
              <label key={option.ending} className="choice">
                <input
                  type="radio"
                  name={`${id}-card`}
                  checked={option.ending === card.ending}
                  onChange={() => {
                    setCard(option)
                    setProblem('')
                  }}
                />
                <img src={option.image} alt="" />
                <span>{`Test card ${option.ending}`}</span>
                <small>{option.hint}</small>
              </label>
            ))}
          </div>
          <p ref={alert} className="payment__problem" role="alert">{problem}</p>
        </fieldset>
      </form>
    </Panel>
  )
}
