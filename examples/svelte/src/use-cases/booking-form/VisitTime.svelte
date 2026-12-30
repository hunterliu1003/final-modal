<script lang="ts">
  import type { VisitDay } from './booking'
  import { formatDay, formatDays, timesOn } from './booking'

  let { day = $bindable(), time = $bindable(), days, dayProblem, timeProblem }: {
    day: string
    time: string
    days: VisitDay[]
    /** What is wrong with the day or the time. */
    dayProblem?: string
    timeProblem?: string
  } = $props()

  const id = $props.id()
  const times = $derived(timesOn(day, days))

  /** Another day keeps the time, unless it is full. */
  function keepTime() {
    if (!times.some(({ id, full }) => id === time && !full))
      time = ''
  }
</script>

<fieldset class="visit-time" role="radiogroup" aria-required="true" aria-invalid={!!dayProblem} aria-describedby="{id}-day">
  <legend>{formatDays(days[0]!.id, days.at(-1)!.id)}</legend>
  <div class="visit-time__days">
    {#each days as option (option.id)}
      <label class="visit-time__option">
        <input
          bind:group={day}
          type="radio"
          name="day"
          value={option.id}
          disabled={!option.times.length}
          aria-label={formatDay(option.id) + (option.times.length ? '' : ', closed')}
          onchange={keepTime}
        >
        <span>{formatDay(option.id, { weekday: 'short' })}</span>
        <strong>{formatDay(option.id, { day: 'numeric' })}</strong>
      </label>
    {/each}
  </div>
  {#if !times.length}
    <p id="{id}-day" class="hint" aria-live="polite">{dayProblem ?? 'Pick a day to see its times.'}</p>
  {/if}
</fieldset>

{#if times.length}
  <fieldset class="visit-time" role="radiogroup" aria-required="true" aria-invalid={!!timeProblem} aria-describedby="{id}-time">
    <legend>{formatDay(day)}</legend>
    <div class="visit-time__times">
      {#each times as option (option.id)}
        <label class="visit-time__option">
          <input bind:group={time} type="radio" name="time" value={option.id} disabled={option.full}>
          <span>{option.id}</span>
          {#if option.full}
            <small>Full</small>
          {/if}
        </label>
      {/each}
    </div>
    {#if timeProblem}
      <p id="{id}-time" class="hint" aria-live="polite">{timeProblem}</p>
    {/if}
  </fieldset>
{/if}
