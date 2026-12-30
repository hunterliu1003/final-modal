import type { Order } from './checkout'
import { useModals } from '@final-modal/react'
import { Fragment } from 'react'
import { arrival, money } from './checkout'
import { Panel } from './Panel'
import { ProductPicture } from './ProductPicture'
import './checkout.css'

export function SuccessPanel({ order }: { order: Order }) {
  /** However this panel is closed, the checkout is over, and the panels below go with it. */
  const { closeAll } = useModals()

  return (
    <Panel
      title="Order confirmed"
      onClose={closeAll}
      footer={<button type="button" className="button button--primary" onClick={closeAll}>Back to the shop</button>}
    >
      <div className="success" tabIndex={0}>
        <svg className="success__check" viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="32" cy="32" r="30" pathLength="1" transform="rotate(-90 32 32)" />
          <path d="m20 33 8.5 8.5L45 24" pathLength="1" />
        </svg>
        <h3>{`Thank you, ${order.address.name.split(' ')[0]}`}</h3>
        <p>
          {'Order '}
          <strong>{order.number}</strong>
          {` arrives on ${arrival(order.shipping, 'long')} at ${order.address.street}.`}
        </p>
        <div className="success__wall">
          {order.lines.map(({ product }) => <ProductPicture key={product.id} product={product} />)}
        </div>
        <dl className="totals">
          {order.lines.map(({ product, quantity }) => (
            <Fragment key={product.id}>
              <dt>
                {quantity > 1 && `${quantity} × `}
                <span className="work-title">{product.name}</span>
              </dt>
              <dd>{money(product.price * quantity)}</dd>
            </Fragment>
          ))}
          <dt>{`${order.shipping.name} shipping`}</dt>
          <dd>{money(order.shipping.price)}</dd>
          <dt className="totals__sum">Total</dt>
          <dd className="totals__sum">{money(order.total)}</dd>
        </dl>
      </div>
    </Panel>
  )
}
