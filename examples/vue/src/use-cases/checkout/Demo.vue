<script setup lang="ts">
import type { BagLine, Product } from './bag'
import type { Order } from './checkout'
import { useModal } from '@final-modal/vue'
import { computed, onBeforeUnmount, ref, shallowRef } from 'vue'
import { bag, countOf, subtotalOf } from './bag'
import BagPanel from './BagPanel.vue'
import { items, money } from './checkout'
import { address, cards, charge, products, shipping } from './demo'
import PaymentPanel from './PaymentPanel.vue'
import ProductPicture from './ProductPicture.vue'
import SuccessPanel from './SuccessPanel.vue'
import './demo.css'

const lines = shallowRef<readonly BagLine[]>(bag.get())
onBeforeUnmount(bag.subscribe(() => lines.value = bag.get()))
const count = computed(() => countOf(lines.value))

const showBag = ref(false)
const added = shallowRef<Product>()
let timer: ReturnType<typeof setTimeout>

function add(product: Product) {
  bag.add(product)
  added.value = product
  clearTimeout(timer)
  timer = setTimeout(() => added.value = undefined, 1600)
}

/** Opens the payment panel, and gives the order once it is paid, or nothing when the panel was closed before that. */
function pay() {
  return new Promise<Order | undefined>((resolve) => {
    useModal({
      component: PaymentPanel,
      attrs: {
        subtotal: subtotalOf(lines.value),
        address,
        shipping,
        cards,
        charge: payment => charge(payment, lines.value),
        onPaid: resolve,
        onClosed: () => resolve(undefined),
      },
    }).open()
  })
}

async function checkOut() {
  const order = await pay()
  if (!order)
    return
  useModal({ component: SuccessPanel, attrs: { order } }).open()
  bag.clear()
}
</script>

<template>
  <div class="shop">
    <header class="shop__bar">
      <span class="shop__name">Atrium</span>
      <button type="button" class="shop__bag" aria-haspopup="dialog" :aria-label="`Bag, ${count ? items(count) : 'empty'}`" @click="showBag = true">
        <i class="icon icon--shopping-bag" />
        Bag
        <span v-if="count" :key="count" class="shop__count">{{ count }}</span>
      </button>
    </header>

    <main>
      <div class="shop__title">
        <h1>Museum shop</h1>
        <p class="muted">
          Prints from the collection, framed in our workshop. And one small hippo.
        </p>
      </div>
      <ul class="shop__products">
        <li v-for="product in products" :key="product.id" class="shop__product">
          <ProductPicture :product />
          <h2 class="work-title">
            {{ product.name }}
          </h2>
          <p class="muted">
            {{ product.note }}
          </p>
          <div class="shop__buy">
            <span>{{ money(product.price) }}</span>
            <button type="button" class="button" @click="add(product)">
              <template v-if="added === product">
                <i class="icon icon--check" />Added
              </template>
              <template v-else>
                Add to bag
              </template>
              <span class="visually-hidden">{{ product.name }}</span>
            </button>
          </div>
        </li>
      </ul>
    </main>

    <p class="visually-hidden" role="status">
      {{ added && `${added.name} added. ${items(count)} in the bag.` }}
    </p>

    <BagPanel
      v-model="showBag"
      :lines
      :shipping="shipping[0]!.price"
      @quantity="bag.setQuantity"
      @check-out="checkOut"
    />
  </div>
</template>
