import type { Product } from './bag'
import { useModal } from '@final-modal/react'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { bag, countOf } from './bag'
import { BagPanel } from './BagPanel'
import { items, money } from './checkout'
import { address, cards, charge, products, shipping } from './demo'
import { PaymentPanel } from './PaymentPanel'
import { ProductPicture } from './ProductPicture'
import { SuccessPanel } from './SuccessPanel'
import './demo.css'

export default function Demo() {
  const lines = useSyncExternalStore(bag.subscribe, bag.get, bag.get)
  const count = countOf(lines)

  const [showBag, setShowBag] = useState(false)
  /** A new object each time: the time starts over for the same product, too. */
  const [added, setAdded] = useState<{ product: Product }>()

  const success = useModal({ component: SuccessPanel })
  const payment = useModal({
    component: PaymentPanel,
    props: { lines, address, shipping, cards, charge, onPaid: order => success.open({ order }) },
  })

  function add(product: Product) {
    bag.add(product)
    setAdded({ product })
  }

  useEffect(() => {
    const timer = setTimeout(setAdded, 1600, undefined)
    return () => clearTimeout(timer)
  }, [added])

  return (
    <div className="shop">
      <header className="shop__bar">
        <span className="shop__name">Atrium</span>
        <button type="button" className="shop__bag" aria-haspopup="dialog" aria-label={`Bag, ${count ? items(count) : 'empty'}`} onClick={() => setShowBag(true)}>
          <i className="icon icon--shopping-bag" />
          Bag
          {count > 0 && <span key={count} className="shop__count">{count}</span>}
        </button>
      </header>

      <main>
        <div className="shop__title">
          <h1>Museum shop</h1>
          <p className="muted">Prints from the collection, framed in our workshop. And one small hippo.</p>
        </div>
        <ul className="shop__products">
          {products.map(product => (
            <li key={product.id} className="shop__product">
              <ProductPicture product={product} />
              <h2 className="work-title">{product.name}</h2>
              <p className="muted">{product.note}</p>
              <div className="shop__buy">
                <span>{money(product.price)}</span>
                <button type="button" className="button" onClick={() => add(product)}>
                  {added?.product === product
                    ? (
                        <>
                          <i className="icon icon--check" />
                          Added
                        </>
                      )
                    : 'Add to bag'}
                  <span className="visually-hidden">{product.name}</span>
                </button>
              </div>
            </li>
          ))}
        </ul>
      </main>

      <p className="visually-hidden" role="status">{added && `${added.product.name} added. ${items(count)} in the bag.`}</p>

      <BagPanel
        open={showBag}
        onOpenChange={setShowBag}
        lines={lines}
        shipping={shipping[0]!.price}
        onQuantityChange={bag.setQuantity}
        onCheckOut={() => payment.open()}
      />
    </div>
  )
}
