import type { BagLine } from './bag'
import type { Address, Card, Order, Payment, Shipping } from './checkout'
import { createSignal, createUniqueId, flush, For, Show } from 'solid-js'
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

/** A blank is no address, but would do for `required`. */
function trim({ currentTarget: field }: { currentTarget: HTMLInputElement }) {
  field.value = field.value.trim()
}

export function PaymentPanel(props: PaymentPanelProps) {
  const id = createUniqueId()
  let payButton!: HTMLButtonElement
  let alert!: HTMLParagraphElement

  /** By their names: the next answer of a server brings the same options as new objects. */
  const [speedName, setSpeedName] = createSignal('')
  const [ending, setEnding] = createSignal('')
  const speed = () => props.shipping.find(({ name }) => name === speedName()) ?? props.shipping[0]!
  const card = () => props.cards.find(card => card.ending === ending()) ?? props.cards[0]!
  const total = () => subtotalOf(props.lines) + speed().price

  /** Meanwhile everything in the form is disabled, and a keyboard scrolls it by the form itself. */
  const [paying, setPaying] = createSignal(false)
  const [problem, setProblem] = createSignal('')

  async function pay(form: HTMLFormElement) {
    if (paying())
      return
    const entered = new FormData(form)
    const text = (name: keyof Address) => String(entered.get(name))
    /** What gets disabled loses the focus, and a screen reader its place. */
    payButton.focus()
    setPaying(true)
    setProblem('')
    try {
      const order = await props.charge({
        lines: props.lines,
        address: { name: text('name'), street: text('street'), city: text('city'), postcode: text('postcode') },
        shipping: speed(),
        card: card(),
        total: total(),
      })
      /** Somebody may have left the page meanwhile, and the order must not open over the next one. */
      if (payButton.isConnected)
        props.onPaid(order)
    }
    catch (error) {
      setProblem((error as Error).message)
      flush()
      alert.scrollIntoView({ block: 'nearest' })
    }
    finally {
      setPaying(false)
    }
  }

  return (
    <Panel
      title="Payment"
      busy={paying()}
      status={paying() ? 'Paying. One moment, please.' : ''}
      footer={(
        <>
          <button ref={payButton} type="submit" form={id} class="button button--primary" aria-disabled={paying() ? 'true' : 'false'}>
            <Show when={paying()} fallback={`Pay ${money(total())}`}>
              <i class="payment__spinner" />
              Paying
            </Show>
          </button>
          <p class="payment__demo">Demo: nothing is charged</p>
        </>
      )}
    >
      <form
        id={id}
        class="payment"
        tabindex={paying() ? 0 : -1}
        onSubmit={(event) => {
          event.preventDefault()
          pay(event.currentTarget)
        }}
        onFocusIn={showField}
      >
        <fieldset disabled={paying()}>
          <legend>Send to</legend>
          <div class="payment__fields">
            <label class="field payment__wide">
              <span>Name</span>
              <input name="name" required autocomplete="name" defaultValue={props.address.name} onChange={trim} />
            </label>
            <label class="field payment__wide">
              <span>Street</span>
              <input name="street" required autocomplete="address-line1" defaultValue={props.address.street} onChange={trim} />
            </label>
            <label class="field">
              <span>City</span>
              <input name="city" required autocomplete="address-level2" defaultValue={props.address.city} onChange={trim} />
            </label>
            <label class="field">
              <span>Postcode</span>
              <input name="postcode" required autocomplete="postal-code" defaultValue={props.address.postcode} onChange={trim} />
            </label>
          </div>
        </fieldset>

        <fieldset disabled={paying()}>
          <legend>Shipping</legend>
          <div class="payment__fields">
            <For each={props.shipping} keyed={option => option.name}>
              {option => (
                <label class="choice">
                  <input type="radio" name={`${id}-shipping`} checked={option().name === speed().name} onChange={() => setSpeedName(option().name)} />
                  <span>{option().name}</span>
                  <span>{money(option().price)}</span>
                  <small>{`By ${arrival(option(), 'short')}`}</small>
                </label>
              )}
            </For>
          </div>
        </fieldset>

        <fieldset disabled={paying()}>
          <legend>Pay with</legend>
          <div class="payment__fields">
            <For each={props.cards} keyed={option => option.ending}>
              {option => (
                <label class="choice">
                  <input
                    type="radio"
                    name={`${id}-card`}
                    checked={option().ending === card().ending}
                    onChange={() => {
                      setEnding(option().ending)
                      setProblem('')
                    }}
                  />
                  <img src={option().image} alt="" />
                  <span>{`Test card ${option().ending}`}</span>
                  <small>{option().hint}</small>
                </label>
              )}
            </For>
          </div>
          <p ref={alert} class="payment__problem" role="alert">{problem()}</p>
        </fieldset>
      </form>
    </Panel>
  )
}
