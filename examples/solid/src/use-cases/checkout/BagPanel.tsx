import type { BagLine, Product } from './bag'
import { flush, For, Show } from 'solid-js'
import { countOf, subtotalOf } from './bag'
import { items, money } from './checkout'
import { collapse } from './motion'
import { Panel } from './Panel'
import { ProductPicture } from './ProductPicture'
import './checkout.css'

interface BagPanelProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  lines: readonly BagLine[]
  /** In cents. */
  shipping: number
  onQuantityChange: (product: Product, quantity: number) => void
  onCheckOut: () => void
}

export function BagPanel(props: BagPanelProps) {
  const subtotal = () => subtotalOf(props.lines)
  /** Set by a function: with `ref={lookAround}`, Solid keeps the button of last time in memory, and the modal around it. */
  let lookAround: HTMLButtonElement | undefined

  /** The line folds before it leaves the bag. Until then nobody checks out, and a double click does not take the next line along. */
  let removing = false

  async function remove(product: Product, button: HTMLButtonElement) {
    if (removing)
      return
    removing = true
    const line = button.closest('li')!
    const neighbor = line.nextElementSibling ?? line.previousElementSibling
    /** The focus would leave the panel together with the button. */
    neighbor?.querySelector<HTMLElement>('.bag__remove')!.focus()
    await collapse(line)
    removing = false
    props.onQuantityChange(product, 0)
    flush()
    lookAround?.focus()
  }

  return (
    <Panel
      open={props.open}
      onOpenChange={props.onOpenChange}
      title="Your bag"
      status={props.lines.length ? `${items(countOf(props.lines))}, ${money(subtotal())}` : 'Your bag is empty.'}
      footer={props.lines.length > 0 && (
        <>
          <dl class="totals">
            <dt>Subtotal</dt>
            <dd>{money(subtotal())}</dd>
            <dt>Shipping</dt>
            <dd>{money(props.shipping)}</dd>
            <dt class="totals__sum">Total</dt>
            <dd class="totals__sum">{money(subtotal() + props.shipping)}</dd>
          </dl>
          <button type="button" class="button button--primary" onClick={() => removing || props.onCheckOut()}>Check out</button>
        </>
      )}
    >
      <Show
        when={props.lines.length}
        fallback={(
          <div class="bag__empty">
            <span class="picture picture--print picture--oak"><span style={{ '--ratio': 1.4 }} /></span>
            <h3 class="work-title">Still Life with Nothing</h3>
            <p class="muted">Your bag is empty.</p>
            <button ref={(button) => { lookAround = button }} type="button" class="button" onClick={() => props.onOpenChange(false)}>Look around</button>
          </div>
        )}
      >
        <ul class="bag__lines">
          <For each={props.lines} keyed={line => line.product.id}>
            {line => (
              <li class="bag__line">
                <ProductPicture product={line().product} />
                <h3 class="work-title">{line().product.name}</h3>
                <span>{money(line().product.price * line().quantity)}</span>
                <p>{line().product.note}</p>
                <div class="stepper" role="group" aria-label={`Quantity of ${line().product.name}`}>
                  <button
                    type="button"
                    aria-label="One less"
                    aria-disabled={line().quantity === 1 ? 'true' : 'false'}
                    onClick={() => line().quantity > 1 && props.onQuantityChange(line().product, line().quantity - 1)}
                  >
                    <i class="icon icon--minus" />
                  </button>
                  <span>{line().quantity}</span>
                  <button type="button" aria-label="One more" onClick={() => props.onQuantityChange(line().product, line().quantity + 1)}>
                    <i class="icon icon--plus" />
                  </button>
                </div>
                <button type="button" class="bag__remove" aria-label={`Remove ${line().product.name}`} onClick={event => remove(line().product, event.currentTarget)}>Remove</button>
              </li>
            )}
          </For>
        </ul>
      </Show>
    </Panel>
  )
}
