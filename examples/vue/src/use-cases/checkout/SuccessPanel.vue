<script setup lang="ts">
import type { Order } from './checkout'
import { useVfm } from '@final-modal/vue'
import { day, money } from './checkout'
import Panel from './Panel.vue'
import ProductPicture from './ProductPicture.vue'
import './checkout.css'

const { order } = defineProps<{ order: Order }>()

/** However this panel is closed, the checkout is over, and the panels below go with it. */
const { closeAll } = useVfm()
</script>

<template>
  <Panel title="Order confirmed" @before-close="closeAll()">
    <div class="success" tabindex="0">
      <svg class="success__check" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="30" pathLength="1" transform="rotate(-90 32 32)" />
        <path d="m20 33 8.5 8.5L45 24" pathLength="1" />
      </svg>
      <h3>Thank you, {{ order.address.name.split(' ')[0] }}</h3>
      <p>
        Order <strong>{{ order.number }}</strong> arrives on {{ day(order.shipping.arrives, 'long') }} at {{ order.address.street }}.
      </p>
      <div class="success__wall">
        <ProductPicture v-for="{ product } in order.lines" :key="product.id" :product />
      </div>
      <dl class="totals">
        <template v-for="{ product, quantity } in order.lines" :key="product.id">
          <dt>
            {{ quantity > 1 ? `${quantity} × ` : '' }}<span class="work-title">{{ product.name }}</span>
          </dt>
          <dd>{{ money(product.price * quantity) }}</dd>
        </template>
        <dt>{{ order.shipping.name }} shipping</dt>
        <dd>{{ money(order.shipping.price) }}</dd>
        <dt class="totals__sum">
          Total
        </dt>
        <dd class="totals__sum">
          {{ money(order.total) }}
        </dd>
      </dl>
    </div>

    <template #footer>
      <button type="button" class="button button--primary" @click="closeAll()">
        Back to the shop
      </button>
    </template>
  </Panel>
</template>
