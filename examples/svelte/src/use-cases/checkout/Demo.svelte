<script lang="ts">
  import type { Product } from './bag'
  import { useModal } from '@final-modal/svelte'
  import { onMount } from 'svelte'
  import { bag, countOf } from './bag'
  import BagPanel from './BagPanel.svelte'
  import { items, money } from './checkout'
  import { address, cards, charge, products, shipping } from './demo'
  import PaymentPanel from './PaymentPanel.svelte'
  import ProductPicture from './ProductPicture.svelte'
  import SuccessPanel from './SuccessPanel.svelte'
  import './demo.css'

  let lines = $state.raw(bag.get())
  onMount(() => bag.subscribe(() => lines = bag.get()))
  const count = $derived(countOf(lines))

  let showBag = $state(false)
  let added = $state.raw<Product>()
  let timer: ReturnType<typeof setTimeout>

  function add(product: Product) {
    bag.add(product)
    added = product
    clearTimeout(timer)
    timer = setTimeout(() => added = undefined, 1600)
  }

  const success = useModal({ component: SuccessPanel })
  const payment = useModal({
    component: PaymentPanel,
    props: { address, shipping, cards, charge, onPaid: order => success.open({ order }) },
  })

  /** It keeps the lines that it opens with: the bag is empty before it has left. */
  const checkOut = () => payment.open({ lines })
</script>

<div class="shop">
  <header class="shop__bar">
    <span class="shop__name">Atrium</span>
    <button type="button" class="shop__bag" aria-haspopup="dialog" aria-label="Bag, {count ? items(count) : 'empty'}" onclick={() => showBag = true}>
      <i class="icon icon--shopping-bag"></i>
      Bag
      {#if count}
        {#key count}
          <span class="shop__count">{count}</span>
        {/key}
      {/if}
    </button>
  </header>

  <main>
    <div class="shop__title">
      <h1>Museum shop</h1>
      <p class="muted">Prints from the collection, framed in our workshop. And one small hippo.</p>
    </div>
    <ul class="shop__products">
      {#each products as product (product.id)}
        <li class="shop__product">
          <ProductPicture {product} />
          <h2 class="work-title">{product.name}</h2>
          <p class="muted">{product.note}</p>
          <div class="shop__buy">
            <span>{money(product.price)}</span>
            <button type="button" class="button" onclick={() => add(product)}>
              {#if added === product}
                <i class="icon icon--check"></i>Added
              {:else}
                Add to bag
              {/if}
              <span class="visually-hidden">{product.name}</span>
            </button>
          </div>
        </li>
      {/each}
    </ul>
  </main>

  <p class="visually-hidden" role="status">
    {#if added}{added.name} added. {items(count)} in the bag.{/if}
  </p>
</div>

<BagPanel bind:open={showBag} {lines} shipping={shipping[0]!.price} onQuantityChange={bag.setQuantity} onCheckOut={checkOut} />
