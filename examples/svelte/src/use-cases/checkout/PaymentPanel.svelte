<script lang="ts">
  import type { BagLine } from './bag'
  import type { Address, Card, Order, Payment, Shipping } from './checkout'
  import { onDestroy, tick, untrack } from 'svelte'
  import { showField } from '../../lib/show-field'
  import { subtotalOf } from './bag'
  import { arrival, money } from './checkout'
  import Panel from './Panel.svelte'
  import './checkout.css'

  const { lines, address, shipping, cards, charge, onPaid }: {
    lines: readonly BagLine[]
    address: Address
    shipping: Shipping[]
    cards: Card[]
    /** Rejects with what to tell when the card is declined. */
    charge: (payment: Payment) => Promise<Order>
    onPaid: (order: Order) => void
  } = $props()

  const id = $props.id()
  let payButton: HTMLButtonElement
  let alert: HTMLElement | null

  const sendTo = $state(untrack(() => ({ ...address })))
  let speed = $state.raw(untrack(() => shipping[0]!))
  let card = $state.raw(untrack(() => cards[0]!))
  const total = $derived(subtotalOf(lines) + speed.price)

  /** A blank is no address, but would do for `required`. */
  function trim(field: keyof Address) {
    sendTo[field] = sendTo[field].trim()
  }

  let paying = $state(false)
  let problem = $state('')

  /** Somebody may have left the page before it is paid, and the order must not open over the next one. */
  let gone = false
  onDestroy(() => gone = true)

  async function pay(event: SubmitEvent) {
    event.preventDefault()
    if (paying)
      return
    /** What gets disabled loses the focus, and a screen reader its place. */
    payButton.focus()
    paying = true
    problem = ''
    try {
      const order = await charge({ lines, address: $state.snapshot(sendTo), shipping: speed, card, total })
      if (!gone)
        onPaid(order)
    }
    catch (error) {
      problem = (error as Error).message
      await tick()
      alert?.scrollIntoView({ block: 'nearest' })
    }
    finally {
      paying = false
    }
  }
</script>

<Panel title="Payment" busy={paying} status={paying ? 'Paying. One moment, please.' : ''}>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (while it pays, everything in the form is disabled, and the arrow keys scroll the form itself) -->
  <form {id} class="payment" tabindex={paying ? 0 : -1} onsubmit={pay} onfocusin={showField}>
    <fieldset disabled={paying}>
      <legend>Send to</legend>
      <div class="payment__fields">
        <label class="field payment__wide">
          <span>Name</span>
          <input bind:value={sendTo.name} required autocomplete="name" onchange={() => trim('name')}>
        </label>
        <label class="field payment__wide">
          <span>Street</span>
          <input bind:value={sendTo.street} required autocomplete="address-line1" onchange={() => trim('street')}>
        </label>
        <label class="field">
          <span>City</span>
          <input bind:value={sendTo.city} required autocomplete="address-level2" onchange={() => trim('city')}>
        </label>
        <label class="field">
          <span>Postcode</span>
          <input bind:value={sendTo.postcode} required autocomplete="postal-code" onchange={() => trim('postcode')}>
        </label>
      </div>
    </fieldset>

    <fieldset disabled={paying}>
      <legend>Shipping</legend>
      <div class="payment__fields">
        {#each shipping as option (option.name)}
          <label class="choice">
            <input type="radio" name="{id}-shipping" checked={option.name === speed.name} onchange={() => speed = option}>
            <span>{option.name}</span>
            <span>{money(option.price)}</span>
            <small>By {arrival(option, 'short')}</small>
          </label>
        {/each}
      </div>
    </fieldset>

    <fieldset disabled={paying}>
      <legend>Pay with</legend>
      <div class="payment__fields">
        {#each cards as option (option.ending)}
          <label class="choice">
            <input
              type="radio"
              name="{id}-card"
              checked={option.ending === card.ending}
              onchange={() => {
                card = option
                problem = ''
              }}
            >
            <img src={option.image} alt="">
            <span>Test card {option.ending}</span>
            <small>{option.hint}</small>
          </label>
        {/each}
      </div>
      <p bind:this={alert} class="payment__problem" role="alert">{problem}</p>
    </fieldset>
  </form>

  {#snippet footer()}
    <button bind:this={payButton} type="submit" form={id} class="button button--primary" aria-disabled={paying}>
      {#if paying}
        <i class="payment__spinner"></i>Paying
      {:else}
        Pay {money(total)}
      {/if}
    </button>
    <p class="payment__demo">Demo: nothing is charged</p>
  {/snippet}
</Panel>
