<script setup lang="ts">
import type { Artwork } from '../../art'
import type { Field, Rate, VisitDay } from './booking'
import { useModal } from '@final-modal/vue'
import { computed, reactive, ref, useId } from 'vue'
import { countTickets, formatDay, formatPeople, formatTickets, formatTotal, isStarted, newBooking, problems } from './booking'
import BookingTicket from './BookingTicket.vue'
import KeepDialog from './KeepDialog.vue'
import StepsDialog from './StepsDialog.vue'
import TicketCounts from './TicketCounts.vue'
import VisitTime from './VisitTime.vue'
import './booking-dialog.css'

const { days, rates, work } = defineProps<{
  days: VisitDay[]
  rates: Rate[]
  /** On the ticket. */
  work: Artwork
}>()

const open = defineModel<boolean>()
/** Whether there is a booking to go on with: otherwise it starts over each time it opens. */
const kept = defineModel<boolean>('kept', { required: true })

const id = useId()
const booking = reactive(newBooking(rates))
const seeYou = computed(() => booking.day === days[0]!.id ? 'today' : `on ${formatDay(booking.day, { weekday: 'long' })}`)
const step = ref(0)
const steps = computed(() => [
  { name: 'when', heading: 'When would you like to come?' },
  { name: 'who', heading: 'Who is coming?' },
  { name: 'details', heading: 'Your details' },
  { name: 'review', heading: 'Look it over' },
  { name: 'booked', heading: `See you ${seeYou.value}` },
])
const REVIEW = 3
const booked = computed(() => step.value > REVIEW)

/** The fields of each step. What is wrong with them only shows once the visitor has left them, or wants to go on. */
const fields: Field[][] = [['day', 'time'], [], ['name', 'email'], []]
const checked = reactive(new Set<Field>())
const wrong = computed(() => problems(booking))
const problem = (field: Field) => checked.has(field) ? wrong.value[field] : undefined

/** From the overview, each part leads straight back to it. */
const reviewed = ref(false)

function next() {
  const target = reviewed.value && step.value < REVIEW ? REVIEW : step.value + 1
  const unfinished = fields.slice(0, target).findIndex(names => names.some(name => wrong.value[name]))
  if (unfinished >= 0) {
    fields[unfinished]!.forEach(name => checked.add(name))
    step.value = unfinished
    return
  }
  step.value = target
  reviewed.value ||= target === REVIEW
}

function start() {
  if (kept.value)
    return
  Object.assign(booking, newBooking(rates))
  step.value = 0
  checked.clear()
  reviewed.value = false
}

/** Where the visitor was when asked, and the answer. */
let place: HTMLElement
let answer: 'keep' | 'discard' | undefined
const question = useModal({
  component: KeepDialog,
  attrs: {
    returnFocus: () => open.value && place.focus(),
    onKeep: () => leave('keep'),
    onDiscard: () => leave('discard'),
  },
})

function ask(event: { stop: () => void }) {
  if (!answer && !booked.value && isStarted(booking, rates)) {
    event.stop()
    place = document.activeElement as HTMLElement
    question.open()
    return
  }
  kept.value = answer === 'keep'
  answer = undefined
}

function leave(given: 'keep' | 'discard') {
  answer = given
  open.value = false
}

/** An empty field can wait until the visitor wants to go on, and so can one that is only left for the question. */
function leaveField(field: 'name' | 'email') {
  if (booking[field] && question.status.value === 'closed')
    checked.add(field)
}
</script>

<template>
  <StepsDialog
    v-model="open"
    v-model:step="step"
    title="Book tickets"
    :steps
    :action="booked ? 'Done' : step === REVIEW ? `Book ${formatTickets(countTickets(booking.tickets))}` : 'Continue'"
    @before-open="start"
    @before-close="ask"
    @next="next"
  >
    <template #when>
      <VisitTime v-model:day="booking.day" v-model:time="booking.time" :days :day-problem="problem('day')" :time-problem="problem('time')" />
    </template>

    <template #who>
      <TicketCounts v-model="booking.tickets" :rates />
    </template>

    <template #details>
      <label class="field">
        <span>Name</span>
        <input v-model="booking.name" autocomplete="name" :aria-invalid="!!problem('name')" :aria-describedby="`${id}-name`" @blur="leaveField('name')">
      </label>
      <p :id="`${id}-name`" class="hint" aria-live="polite">
        {{ problem('name') ?? 'We print it on the tickets.' }}
      </p>
      <label class="field">
        <span>Email</span>
        <input v-model="booking.email" type="email" autocomplete="email" :aria-invalid="!!problem('email')" :aria-describedby="`${id}-email`" @blur="leaveField('email')">
      </label>
      <p :id="`${id}-email`" class="hint" aria-live="polite">
        {{ problem('email') ?? 'We send the tickets here.' }}
      </p>
    </template>

    <template #review>
      <dl class="review">
        <div>
          <dt>When</dt>
          <dd>{{ formatDay(booking.day) }}, {{ booking.time }}</dd>
          <dd>
            <button type="button" class="button" aria-label="Change when" @click="step = 0">
              Change
            </button>
          </dd>
        </div>
        <div>
          <dt>Who</dt>
          <dd>{{ formatPeople(booking.tickets, rates) }}</dd>
          <dd>
            <button type="button" class="button" aria-label="Change who" @click="step = 1">
              Change
            </button>
          </dd>
        </div>
        <div>
          <dt>You</dt>
          <dd>{{ booking.name }}<br>{{ booking.email }}</dd>
          <dd>
            <button type="button" class="button" aria-label="Change your details" @click="step = 2">
              Change
            </button>
          </dd>
        </div>
      </dl>
    </template>

    <template #booked>
      <p class="muted">
        We sent the tickets to {{ booking.email }}.
      </p>
      <BookingTicket :booking :rates :work />
    </template>

    <template #summary>
      <template v-if="step && !booked">
        <strong>{{ formatTotal(booking.tickets, rates) }}</strong>
        <span class="muted">{{ formatTickets(countTickets(booking.tickets)) }}</span>
      </template>
    </template>
  </StepsDialog>
</template>
