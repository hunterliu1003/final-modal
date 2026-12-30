<script setup lang="ts">
import type { Booking } from './booking'
import { useModal } from '@final-modal/vue'
import { computed, onBeforeUnmount, ref, shallowRef } from 'vue'
import { artImage } from '../../art'
import { formatDay, formatPrice } from './booking'
import BookingDialog from './BookingDialog.vue'
import { directions, formatOpening, openingOn, openings, rates, visitDays, work } from './demo'
import './demo.css'

const now = ref(new Date())
const today = computed(() => openingOn(now.value))

const kept = ref(false)
const visit = shallowRef<Booking>()
const booking = useModal({
  component: BookingDialog,
  /** What was entered stays while it is closed. */
  keepAlive: true,
  attrs: {
    'days': computed(() => visitDays(now.value)),
    rates,
    work,
    kept,
    'onUpdate:kept': (value: boolean) => kept.value = value,
    'onBooked': (booked: Booking) => visit.value = booked,
  },
})
/** Kept alive, it does not go away with this page. */
onBeforeUnmount(booking.destroy)

function book() {
  /** The page may have been open since yesterday. */
  now.value = new Date()
  booking.open()
}
</script>

<template>
  <div class="visit">
    <header class="visit__bar">
      <span class="visit__name">Atrium</span>
      <span class="muted">Today: {{ formatOpening(today) }}</span>
    </header>
    <main>
      <figure>
        <img class="visit__picture" :src="artImage(work.slug, 1400)" :style="{ background: work.color }" alt="Harvesters cut the wheat and eat lunch under a tree, with hills and a bay behind them">
        <figcaption class="visit__label">
          <span class="work-title">{{ work.title }}</span>
          <span>{{ work.artist }}, {{ work.date }}</span>
          <span>{{ work.room }}</span>
        </figcaption>
      </figure>

      <div class="visit__body">
        <section class="visit__intro">
          <h1>Plan your visit</h1>
          <p>{{ visit ? `We expect you on ${formatDay(visit.day)} at ${visit.time}.` : 'Come in at the time you pick, and stay until we close.' }}</p>
          <button type="button" class="button button--primary" @click="book">
            {{ kept ? 'Continue booking' : 'Book tickets' }}
          </button>
        </section>

        <section>
          <h2>Hours</h2>
          <dl class="visit__table">
            <div v-for="opening in openings" :key="opening.label" :aria-current="opening === today ? 'date' : undefined">
              <dt>{{ opening.label }}</dt>
              <dd>{{ formatOpening(opening) }}</dd>
            </div>
          </dl>
        </section>

        <section>
          <h2>Getting here</h2>
          <dl class="visit__directions">
            <template v-for="{ label, text } in directions" :key="label">
              <dt>{{ label }}</dt>
              <dd>{{ text }}</dd>
            </template>
          </dl>
        </section>

        <section>
          <h2>Tickets</h2>
          <dl class="visit__table">
            <div v-for="{ id, label, price } in rates" :key="id">
              <dt>{{ label }}</dt>
              <dd>{{ formatPrice(price) }}</dd>
            </div>
          </dl>
        </section>
      </div>
    </main>
  </div>
</template>
