import type { Product } from './bag'
import { useModal } from '@final-modal/solid'
import { createEffect, createSignal, For, onSettled, Show } from 'solid-js'
import { bag, countOf } from './bag'
import { BagPanel } from './BagPanel'
import { items, money } from './checkout'
import { address, cards, charge, products, shipping } from './demo'
import { PaymentPanel } from './PaymentPanel'
import { ProductPicture } from './ProductPicture'
import { SuccessPanel } from './SuccessPanel'
import './demo.css'

export default function Demo() {
  const [lines, setLines] = createSignal(bag.get())
  onSettled(() => bag.subscribe(() => setLines(bag.get())))
  const count = () => countOf(lines())

  const [showBag, setShowBag] = createSignal(false)

  /** Not compared, so that adding the same product once more starts the time anew. */
  const [added, setAdded] = createSignal<Product | undefined>(undefined, { equals: false })
  createEffect(added, (added) => {
    if (added) {
      const timer = setTimeout(setAdded, 1600, undefined)
      return () => clearTimeout(timer)
    }
  })

  function add(product: Product) {
    bag.add(product)
    setAdded(product)
  }

  const success = useModal({ component: SuccessPanel })
  const payment = useModal({
    component: PaymentPanel,
    props: { address, shipping, cards, charge, onPaid: order => success.open({ order }) },
  })

  /** It keeps the lines that it opens with: the bag is empty before it has left. */
  const checkOut = () => payment.open({ lines: lines() })

  return (
    <>
      <div class="shop">
        <header class="shop__bar">
          <span class="shop__name">Atrium</span>
          <button type="button" class="shop__bag" aria-haspopup="dialog" aria-label={`Bag, ${count() ? items(count()) : 'empty'}`} onClick={() => setShowBag(true)}>
            <i class="icon icon--shopping-bag" />
            Bag
            <Show when={count()} keyed>
              {count => <span class="shop__count">{count}</span>}
            </Show>
          </button>
        </header>

        <main>
          <div class="shop__title">
            <h1>Museum shop</h1>
            <p class="muted">Prints from the collection, framed in our workshop. And one small hippo.</p>
          </div>
          <ul class="shop__products">
            <For each={products}>
              {product => (
                <li class="shop__product">
                  <ProductPicture product={product} />
                  <h2 class="work-title">{product.name}</h2>
                  <p class="muted">{product.note}</p>
                  <div class="shop__buy">
                    <span>{money(product.price)}</span>
                    <button type="button" class="button" onClick={() => add(product)}>
                      <Show when={added() === product} fallback="Add to bag">
                        <i class="icon icon--check" />
                        Added
                      </Show>
                      <span class="visually-hidden">{product.name}</span>
                    </button>
                  </div>
                </li>
              )}
            </For>
          </ul>
        </main>

        <p class="visually-hidden" role="status">{added() && `${added()!.name} added. ${items(count())} in the bag.`}</p>
      </div>

      <BagPanel
        open={showBag()}
        onOpenChange={setShowBag}
        lines={lines()}
        shipping={shipping[0]!.price}
        onQuantityChange={bag.setQuantity}
        onCheckOut={checkOut}
      />
    </>
  )
}
