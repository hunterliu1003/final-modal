<script setup lang="ts">
import type { Rate, Tickets } from './booking'
import { useId } from 'vue'
import { canAdd, formatPrice, MOST_TICKETS } from './booking'

defineProps<{ rates: Rate[] }>()
const tickets = defineModel<Tickets>({ required: true })
const id = useId()

function add(rate: string, count: number) {
  if (canAdd(tickets.value, rate, count))
    tickets.value = { ...tickets.value, [rate]: tickets.value[rate]! + count }
}
</script>

<template>
  <div class="ticket-counts">
    <div v-for="{ id: rate, label, note, price } in rates" :key="rate" role="group" :aria-labelledby="`${id}-${rate}`">
      <span :id="`${id}-${rate}`" class="ticket-counts__rate">
        <strong>{{ label }}</strong>
        <span class="muted">{{ formatPrice(price) }}{{ note && `, ${note}` }}</span>
      </span>
      <span class="ticket-counts__stepper">
        <!-- Not disabled, which would take the focus away from the button that was just pressed. -->
        <button type="button" class="icon-button" :aria-label="`Fewer ${label}`" :aria-disabled="!canAdd(tickets, rate, -1)" @click="add(rate, -1)">
          <i class="icon icon--minus" />
        </button>
        <output>{{ tickets[rate] }}</output>
        <button type="button" class="icon-button" :aria-label="`More ${label}`" :aria-disabled="!canAdd(tickets, rate, 1)" @click="add(rate, 1)">
          <i class="icon icon--plus" />
        </button>
      </span>
    </div>
  </div>
  <p class="hint">
    Up to {{ MOST_TICKETS }} tickets at a time.
  </p>
</template>
