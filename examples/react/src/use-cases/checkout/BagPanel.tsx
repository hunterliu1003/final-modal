import type { CSSProperties } from 'react'
import type { BagLine, Product } from './bag'
import { useRef } from 'react'
import { flushSync } from 'react-dom'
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

export function BagPanel({ open, onOpenChange, lines, shipping, onQuantityChange, onCheckOut }: BagPanelProps) {
  const subtotal = subtotalOf(lines)
  const lookAround = useRef<HTMLButtonElement>(null)

  /** The line folds before it leaves the bag. Until then nobody checks out, and a double click does not take the next line along. */
  const removing = useRef(false)

  async function remove(product: Product, button: HTMLButtonElement) {
    if (removing.current)
      return
    removing.current = true
    const line = button.closest('li')!
    const neighbor = line.nextElementSibling ?? line.previousElementSibling
    /** The focus would leave the panel together with the button. */
    neighbor?.querySelector<HTMLElement>('.bag__remove')!.focus()
    await collapse(line)
    removing.current = false
    flushSync(() => onQuantityChange(product, 0))
    lookAround.current?.focus()
  }

  return (
    <Panel
      open={open}
      onOpenChange={onOpenChange}
      title="Your bag"
      status={lines.length ? `${items(countOf(lines))}, ${money(subtotal)}` : 'Your bag is empty.'}
      footer={lines.length > 0 && (
        <>
          <dl className="totals">
            <dt>Subtotal</dt>
            <dd>{money(subtotal)}</dd>
            <dt>Shipping</dt>
            <dd>{money(shipping)}</dd>
            <dt className="totals__sum">Total</dt>
            <dd className="totals__sum">{money(subtotal + shipping)}</dd>
          </dl>
          <button type="button" className="button button--primary" onClick={() => removing.current || onCheckOut()}>Check out</button>
        </>
      )}
    >
      {lines.length
        ? (
            <ul className="bag__lines">
              {lines.map(({ product, quantity }) => (
                <li key={product.id} className="bag__line">
                  <ProductPicture product={product} />
                  <h3 className="work-title">{product.name}</h3>
                  <span>{money(product.price * quantity)}</span>
                  <p>{product.note}</p>
                  <div className="stepper" role="group" aria-label={`Quantity of ${product.name}`}>
                    <button type="button" aria-label="One less" aria-disabled={quantity === 1} onClick={() => quantity > 1 && onQuantityChange(product, quantity - 1)}>
                      <i className="icon icon--minus" />
                    </button>
                    <span>{quantity}</span>
                    <button type="button" aria-label="One more" onClick={() => onQuantityChange(product, quantity + 1)}>
                      <i className="icon icon--plus" />
                    </button>
                  </div>
                  <button type="button" className="bag__remove" aria-label={`Remove ${product.name}`} onClick={event => remove(product, event.currentTarget)}>Remove</button>
                </li>
              ))}
            </ul>
          )
        : (
            <div className="bag__empty">
              <span className="picture picture--print picture--oak"><span style={{ '--ratio': 1.4 } as CSSProperties} /></span>
              <h3 className="work-title">Still Life with Nothing</h3>
              <p className="muted">Your bag is empty.</p>
              <button ref={lookAround} type="button" className="button" onClick={() => onOpenChange(false)}>Look around</button>
            </div>
          )}
    </Panel>
  )
}
