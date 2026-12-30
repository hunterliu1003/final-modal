import type { Order } from './checkout'
import { useModals } from '@final-modal/solid'
import { For } from 'solid-js'
import { arrival, money } from './checkout'
import { Panel } from './Panel'
import { ProductPicture } from './ProductPicture'
import './checkout.css'

export function SuccessPanel(props: { order: Order }) {
  /** However this panel is closed, the checkout is over, and the panels below go with it. */
  const { closeAll } = useModals()

  return (
    <Panel
      title="Order confirmed"
      onBeforeClose={closeAll}
      footer={<button type="button" class="button button--primary" onClick={closeAll}>Back to the shop</button>}
    >
      <div class="success" tabindex="0">
        <svg class="success__check" viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="32" cy="32" r="30" pathLength="1" transform="rotate(-90 32 32)" />
          <path d="m20 33 8.5 8.5L45 24" pathLength="1" />
        </svg>
        <h3>{`Thank you, ${props.order.address.name.split(' ')[0]}`}</h3>
        <p>
          {'Order '}
          <strong>{props.order.number}</strong>
          {` arrives on ${arrival(props.order.shipping, 'long')} at ${props.order.address.street}.`}
        </p>
        <div class="success__wall">
          <For each={props.order.lines}>
            {({ product }) => <ProductPicture product={product} />}
          </For>
        </div>
        <dl class="totals">
          <For each={props.order.lines}>
            {({ product, quantity }) => (
              <>
                <dt>
                  {quantity > 1 && `${quantity} × `}
                  <span class="work-title">{product.name}</span>
                </dt>
                <dd>{money(product.price * quantity)}</dd>
              </>
            )}
          </For>
          <dt>{`${props.order.shipping.name} shipping`}</dt>
          <dd>{money(props.order.shipping.price)}</dd>
          <dt class="totals__sum">Total</dt>
          <dd class="totals__sum">{money(props.order.total)}</dd>
        </dl>
      </div>
    </Panel>
  )
}
