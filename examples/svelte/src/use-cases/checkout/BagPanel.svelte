<script lang="ts">
  import type { BagLine, Product } from './bag'
  import { tick } from 'svelte'
  import { countOf, subtotalOf } from './bag'
  import { items, money } from './checkout'
  import { collapse } from './motion'
  import Panel from './Panel.svelte'
  import ProductPicture from './ProductPicture.svelte'
  import './checkout.css'

  let { open = $bindable(), lines, shipping, onQuantityChange, onCheckOut }: {
    open: boolean
    lines: readonly BagLine[]
    /** In cents. */
    shipping: number
    onQuantityChange: (product: Product, quantity: number) => void
    onCheckOut: () => void
  } = $props()

  const subtotal = $derived(subtotalOf(lines))
  let lookAround = $state<HTMLButtonElement>()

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
    onQuantityChange(product, 0)
    await tick()
    lookAround?.focus()
  }
</script>

<Panel
  bind:open
  title="Your bag"
  status={lines.length ? `${items(countOf(lines))}, ${money(subtotal)}` : 'Your bag is empty.'}
  footer={lines.length ? totals : undefined}
>
  {#if lines.length}
    <ul class="bag__lines">
      {#each lines as { product, quantity } (product.id)}
        <li class="bag__line">
          <ProductPicture {product} />
          <h3 class="work-title">{product.name}</h3>
          <span>{money(product.price * quantity)}</span>
          <p>{product.note}</p>
          <div class="stepper" role="group" aria-label="Quantity of {product.name}">
            <button type="button" aria-label="One less" aria-disabled={quantity === 1} onclick={() => quantity > 1 && onQuantityChange(product, quantity - 1)}>
              <i class="icon icon--minus"></i>
            </button>
            <span>{quantity}</span>
            <button type="button" aria-label="One more" onclick={() => onQuantityChange(product, quantity + 1)}>
              <i class="icon icon--plus"></i>
            </button>
          </div>
          <button type="button" class="bag__remove" aria-label="Remove {product.name}" onclick={event => remove(product, event.currentTarget)}>Remove</button>
        </li>
      {/each}
    </ul>
  {:else}
    <div class="bag__empty">
      <span class="picture picture--print picture--oak"><span style:--ratio="1.4"></span></span>
      <h3 class="work-title">Still Life with Nothing</h3>
      <p class="muted">Your bag is empty.</p>
      <button bind:this={lookAround} type="button" class="button" onclick={() => open = false}>Look around</button>
    </div>
  {/if}
</Panel>

{#snippet totals()}
  <dl class="totals">
    <dt>Subtotal</dt>
    <dd>{money(subtotal)}</dd>
    <dt>Shipping</dt>
    <dd>{money(shipping)}</dd>
    <dt class="totals__sum">Total</dt>
    <dd class="totals__sum">{money(subtotal + shipping)}</dd>
  </dl>
  <button type="button" class="button button--primary" onclick={() => removing || onCheckOut()}>Check out</button>
{/snippet}
