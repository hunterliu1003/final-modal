import type { VisitDay } from './booking'
import { createMemo, createUniqueId, For, Show } from 'solid-js'
import { formatDay, formatDays, timesOn } from './booking'

interface VisitTimeProps {
  days: VisitDay[]
  day: string
  time: string
  onChange: (visit: { day: string, time: string }) => void
  /** What is wrong with the day or the time. */
  dayProblem?: string
  timeProblem?: string
}

export function VisitTime(props: VisitTimeProps) {
  const id = createUniqueId()
  const times = createMemo(() => timesOn(props.day, props.days))

  /** Another day keeps the time, unless it is full. */
  function pickDay(day: string) {
    const isFree = timesOn(day, props.days).some(({ id, full }) => id === props.time && !full)
    props.onChange({ day, time: isFree ? props.time : '' })
  }

  return (
    <>
      <fieldset class="visit-time" role="radiogroup" aria-required="true" aria-invalid={props.dayProblem ? 'true' : 'false'} aria-describedby={`${id}-day`}>
        <legend>{formatDays(props.days[0]!.id, props.days.at(-1)!.id)}</legend>
        <div class="visit-time__days">
          <For each={props.days} keyed={day => day.id}>
            {day => (
              <label class="visit-time__option">
                <input
                  type="radio"
                  name="day"
                  checked={props.day === day().id}
                  disabled={!day().times.length}
                  aria-label={formatDay(day().id) + (day().times.length ? '' : ', closed')}
                  onChange={() => pickDay(day().id)}
                />
                <span>{formatDay(day().id, { weekday: 'short' })}</span>
                <strong>{formatDay(day().id, { day: 'numeric' })}</strong>
              </label>
            )}
          </For>
        </div>
        <Show when={!times().length}>
          <p id={`${id}-day`} class="hint" aria-live="polite">{props.dayProblem ?? 'Pick a day to see its times.'}</p>
        </Show>
      </fieldset>

      <Show when={times().length}>
        <fieldset class="visit-time" role="radiogroup" aria-required="true" aria-invalid={props.timeProblem ? 'true' : 'false'} aria-describedby={`${id}-time`}>
          <legend>{formatDay(props.day)}</legend>
          <div class="visit-time__times">
            <For each={times()} keyed={time => time.id}>
              {time => (
                <label class="visit-time__option">
                  <input type="radio" name="time" checked={props.time === time().id} disabled={time().full} onChange={() => props.onChange({ day: props.day, time: time().id })} />
                  <span>{time().id}</span>
                  <Show when={time().full}><small>Full</small></Show>
                </label>
              )}
            </For>
          </div>
          <Show when={props.timeProblem}>
            <p id={`${id}-time`} class="hint" aria-live="polite">{props.timeProblem}</p>
          </Show>
        </fieldset>
      </Show>
    </>
  )
}
