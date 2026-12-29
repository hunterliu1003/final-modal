<script setup lang="ts">
import type { Artwork } from '../../art'
import type { Booking, Rate } from './booking'
import { artImage } from '../../art'
import { countTickets, formatDay, formatPeople, formatTickets } from './booking'

defineProps<{
  booking: Booking
  rates: Rate[]
  work: Artwork
}>()
</script>

<template>
  <div class="ticket">
    <div class="ticket__paper">
      <div class="ticket__picture" :style="{ background: work.color }">
        <img :src="artImage(work.slug, 1400)" :alt="`A detail of ${work.title}`">
      </div>
      <div class="ticket__stub">
        <span class="ticket__name">Atrium</span>
        <span class="muted">{{ formatTickets(countTickets(booking.tickets)) }}</span>
        <strong>{{ formatDay(booking.day, { weekday: 'short', day: 'numeric', month: 'long' }) }}</strong>
        <strong>{{ booking.time }}</strong>
        <p>{{ booking.name }}</p>
        <p class="muted">
          {{ formatPeople(booking.tickets, rates) }}
        </p>
        <i class="ticket__code" />
      </div>
    </div>
  </div>
</template>
