<script setup lang="ts">
import type { VisitDay } from './booking'
import { computed, useId, watch } from 'vue'
import { formatDay, formatDays, timesOn } from './booking'

const { days } = defineProps<{
  days: VisitDay[]
  /** What is wrong with the day or the time. */
  dayProblem?: string
  timeProblem?: string
}>()

const day = defineModel<string>('day', { required: true })
const time = defineModel<string>('time', { required: true })

const id = useId()
const times = computed(() => timesOn(day.value, days))

/** Another day keeps the time, unless it is full. */
watch(times, () => {
  if (!times.value.some(({ id, full }) => id === time.value && !full))
    time.value = ''
})
</script>

<template>
  <fieldset class="visit-time" role="radiogroup" aria-required="true" :aria-invalid="!!dayProblem" :aria-describedby="`${id}-day`">
    <legend>{{ formatDays(days[0]!.id, days.at(-1)!.id) }}</legend>
    <div class="visit-time__days">
      <label v-for="option in days" :key="option.id" class="visit-time__option">
        <input
          v-model="day"
          type="radio"
          name="day"
          :value="option.id"
          :disabled="!option.times.length"
          :aria-label="formatDay(option.id) + (option.times.length ? '' : ', closed')"
        >
        <span>{{ formatDay(option.id, { weekday: 'short' }) }}</span>
        <strong>{{ formatDay(option.id, { day: 'numeric' }) }}</strong>
      </label>
    </div>
    <p v-if="!times.length" :id="`${id}-day`" class="hint" aria-live="polite">
      {{ dayProblem ?? 'Pick a day to see its times.' }}
    </p>
  </fieldset>

  <fieldset v-if="times.length" class="visit-time" role="radiogroup" aria-required="true" :aria-invalid="!!timeProblem" :aria-describedby="`${id}-time`">
    <legend>{{ formatDay(day) }}</legend>
    <div class="visit-time__times">
      <label v-for="option in times" :key="option.id" class="visit-time__option">
        <input v-model="time" type="radio" name="time" :value="option.id" :disabled="option.full">
        <span>{{ option.id }}</span>
        <small v-if="option.full">Full</small>
      </label>
    </div>
    <p v-if="timeProblem" :id="`${id}-time`" class="hint" aria-live="polite">
      {{ timeProblem }}
    </p>
  </fieldset>
</template>
