<script lang="ts">
  import type { Order } from './checkout'
  import { useModals } from '@final-modal/svelte'
  import { arrival, money } from './checkout'
  import Panel from './Panel.svelte'
  import ProductPicture from './ProductPicture.svelte'
  import './checkout.css'

  const { order }: { order: Order } = $props()

  /** However this panel is closed, the checkout is over, and the panels below go with it. */
  const { closeAll } = useModals()
</script>

<Panel title="Order confirmed" onBeforeClose={closeAll}>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (the arrow keys scroll it) -->
  <div class="success" tabindex="0">
    <svg class="success__check" viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="30" pathLength="1" transform="rotate(-90 32 32)" />
      <path d="m20 33 8.5 8.5L45 24" pathLength="1" />
    </svg>
    <h3>Thank you, {order.address.name.split(' ')[0]}</h3>
    <p>Order <strong>{order.number}</strong> arrives on {arrival(order.shipping, 'long')} at {order.address.street}.</p>
    <div class="success__wall">
      {#each order.lines as { product } (product.id)}
        <ProductPicture {product} />
      {/each}
    </div>
    <dl class="totals">
      {#each order.lines as { product, quantity } (product.id)}
        <dt>{quantity > 1 ? `${quantity} × ` : ''}<span class="work-title">{product.name}</span></dt>
        <dd>{money(product.price * quantity)}</dd>
      {/each}
      <dt>{order.shipping.name} shipping</dt>
      <dd>{money(order.shipping.price)}</dd>
      <dt class="totals__sum">Total</dt>
      <dd class="totals__sum">{money(order.total)}</dd>
    </dl>
  </div>

  {#snippet footer()}
    <button type="button" class="button button--primary" onclick={closeAll}>Back to the shop</button>
  {/snippet}
</Panel>
