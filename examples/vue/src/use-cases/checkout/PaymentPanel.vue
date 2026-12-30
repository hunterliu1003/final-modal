<script setup lang="ts">
import type { BagLine } from './bag'
import type { Address, Card, Order, Payment, Shipping } from './checkout'
import { computed, nextTick, reactive, ref, useId, useTemplateRef } from 'vue'
import { showField } from '../../lib/show-field'
import { subtotalOf } from './bag'
import { arrival, money } from './checkout'
import Panel from './Panel.vue'
import './checkout.css'

const { lines, address, shipping, cards, charge } = defineProps<{
  lines: readonly BagLine[]
  address: Address
  shipping: Shipping[]
  cards: Card[]
  /** Rejects with what to tell when the card is declined. */
  charge: (payment: Payment) => Promise<Order>
}>()

const emit = defineEmits<{ paid: [order: Order] }>()

const id = useId()
const payButton = useTemplateRef('payButton')
const alert = useTemplateRef('alert')

const sendTo = reactive({ ...address })
const speed = ref(shipping[0]!)
const card = ref(cards[0]!)
/** As they are when it opens: the bag is empty before this panel has left. */
const bought = lines
const total = computed(() => subtotalOf(bought) + speed.value.price)

/** Meanwhile everything in the form is disabled, and a keyboard scrolls it by the form itself. */
const paying = ref(false)
const problem = ref('')

async function pay() {
  if (paying.value)
    return
  /** What gets disabled loses the focus, and the panel would not hear Esc any more. */
  payButton.value!.focus()
  paying.value = true
  problem.value = ''
  try {
    emit('paid', await charge({ lines: bought, address: sendTo, shipping: speed.value, card: card.value, total: total.value }))
  }
  catch (error) {
    problem.value = (error as Error).message
    await nextTick()
    alert.value?.scrollIntoView({ block: 'nearest' })
  }
  finally {
    paying.value = false
  }
}
</script>

<template>
  <Panel title="Payment" :busy="paying" :status="paying ? 'Paying. One moment, please.' : ''">
    <form :id class="payment" :tabindex="paying ? 0 : -1" @submit.prevent="pay" @focusin="showField">
      <fieldset :disabled="paying">
        <legend>Send to</legend>
        <div class="payment__fields">
          <label class="field payment__wide"><span>Name</span><input v-model.trim="sendTo.name" required autocomplete="name"></label>
          <label class="field payment__wide"><span>Street</span><input v-model.trim="sendTo.street" required autocomplete="address-line1"></label>
          <label class="field"><span>City</span><input v-model.trim="sendTo.city" required autocomplete="address-level2"></label>
          <label class="field"><span>Postcode</span><input v-model.trim="sendTo.postcode" required autocomplete="postal-code"></label>
        </div>
      </fieldset>

      <fieldset :disabled="paying">
        <legend>Shipping</legend>
        <div class="payment__fields">
          <label v-for="option in shipping" :key="option.name" class="choice">
            <input v-model="speed" type="radio" :name="`${id}-shipping`" :value="option">
            <span>{{ option.name }}</span>
            <span>{{ money(option.price) }}</span>
            <small>By {{ arrival(option, 'short') }}</small>
          </label>
        </div>
      </fieldset>

      <fieldset :disabled="paying">
        <legend>Pay with</legend>
        <div class="payment__fields">
          <label v-for="option in cards" :key="option.ending" class="choice">
            <input v-model="card" type="radio" :name="`${id}-card`" :value="option" @change="problem = ''">
            <img :src="option.image" alt="">
            <span>Test card {{ option.ending }}</span>
            <small>{{ option.hint }}</small>
          </label>
        </div>
        <p ref="alert" class="payment__problem" role="alert">
          {{ problem }}
        </p>
      </fieldset>
    </form>

    <template #footer>
      <button ref="payButton" type="submit" :form="id" class="button button--primary" :aria-disabled="paying">
        <template v-if="paying">
          <i class="payment__spinner" />Paying
        </template>
        <template v-else>
          Pay {{ money(total) }}
        </template>
      </button>
      <p class="payment__demo">
        Demo: nothing is charged
      </p>
    </template>
  </Panel>
</template>
