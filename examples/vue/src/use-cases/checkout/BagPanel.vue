<script setup lang="ts">
import type { BagLine, Product } from './bag'
import { computed, nextTick, useTemplateRef } from 'vue'
import { countOf, subtotalOf } from './bag'
import { items, money } from './checkout'
import { collapse } from './motion'
import Panel from './Panel.vue'
import ProductPicture from './ProductPicture.vue'
import './checkout.css'

const { lines, shipping } = defineProps<{
  lines: readonly BagLine[]
  /** In cents. */
  shipping: number
}>()

const emit = defineEmits<{
  quantity: [product: Product, quantity: number]
  checkOut: []
}>()

const subtotal = computed(() => subtotalOf(lines))
const leave = useTemplateRef('leave')

/** The line folds before it leaves the bag. Until then nobody checks out, and a double click does not take the next line along. */
let removing = false

async function remove(product: Product, event: MouseEvent) {
  if (removing)
    return
  removing = true
  const line = (event.currentTarget as HTMLElement).closest('li')!
  const neighbor = line.nextElementSibling ?? line.previousElementSibling
  /** The focus would leave the panel together with the button. */
  neighbor?.querySelector<HTMLElement>('.bag__remove')!.focus()
  await collapse(line)
  removing = false
  emit('quantity', product, 0)
  await nextTick()
  leave.value?.focus()
}
</script>

<template>
  <Panel title="Your bag" :status="lines.length ? `${items(countOf(lines))}, ${money(subtotal)}` : 'Your bag is empty.'">
    <template #default="{ close }">
      <ul v-if="lines.length" class="bag__lines">
        <li v-for="{ product, quantity } in lines" :key="product.id" class="bag__line">
          <ProductPicture :product />
          <h3 class="work-title">
            {{ product.name }}
          </h3>
          <span>{{ money(product.price * quantity) }}</span>
          <p>{{ product.note }}</p>
          <div class="stepper" role="group" :aria-label="`Quantity of ${product.name}`">
            <button type="button" aria-label="One less" :aria-disabled="quantity === 1" @click="quantity > 1 && emit('quantity', product, quantity - 1)">
              <i class="icon icon--minus" />
            </button>
            <span>{{ quantity }}</span>
            <button type="button" aria-label="One more" @click="emit('quantity', product, quantity + 1)">
              <i class="icon icon--plus" />
            </button>
          </div>
          <button type="button" class="bag__remove" :aria-label="`Remove ${product.name}`" @click="remove(product, $event)">
            Remove
          </button>
        </li>
      </ul>
      <div v-else class="bag__empty">
        <span class="picture picture--print picture--oak"><span style="--ratio: 1.4" /></span>
        <h3 class="work-title">
          Still Life with Nothing
        </h3>
        <p class="muted">
          Your bag is empty.
        </p>
        <button ref="leave" type="button" class="button" @click="close">
          Look around
        </button>
      </div>
    </template>

    <template v-if="lines.length" #footer>
      <dl class="totals">
        <dt>Subtotal</dt>
        <dd>{{ money(subtotal) }}</dd>
        <dt>Shipping</dt>
        <dd>{{ money(shipping) }}</dd>
        <dt class="totals__sum">
          Total
        </dt>
        <dd class="totals__sum">
          {{ money(subtotal + shipping) }}
        </dd>
      </dl>
      <button type="button" class="button button--primary" @click="removing || emit('checkOut')">
        Check out
      </button>
    </template>
  </Panel>
</template>
