import type { VisitDay } from './booking'
import { useId } from 'react'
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

export function VisitTime({ days, day, time, onChange, dayProblem, timeProblem }: VisitTimeProps) {
  const id = useId()
  const times = timesOn(day, days)

  /** Another day keeps the time, unless it is full. */
  function pickDay(next: string) {
    const isFree = timesOn(next, days).some(({ id, full }) => id === time && !full)
    onChange({ day: next, time: isFree ? time : '' })
  }

  return (
    <>
      <fieldset className="visit-time" role="radiogroup" aria-required="true" aria-invalid={!!dayProblem} aria-describedby={`${id}-day`}>
        <legend>{formatDays(days[0]!.id, days.at(-1)!.id)}</legend>
        <div className="visit-time__days">
          {days.map(option => (
            <label key={option.id} className="visit-time__option">
              <input
                type="radio"
                name="day"
                checked={day === option.id}
                disabled={!option.times.length}
                aria-label={formatDay(option.id) + (option.times.length ? '' : ', closed')}
                onChange={() => pickDay(option.id)}
              />
              <span>{formatDay(option.id, { weekday: 'short' })}</span>
              <strong>{formatDay(option.id, { day: 'numeric' })}</strong>
            </label>
          ))}
        </div>
        {!times.length && (
          <p id={`${id}-day`} className="hint" aria-live="polite">{dayProblem ?? 'Pick a day to see its times.'}</p>
        )}
      </fieldset>

      {times.length > 0 && (
        <fieldset className="visit-time" role="radiogroup" aria-required="true" aria-invalid={!!timeProblem} aria-describedby={`${id}-time`}>
          <legend>{formatDay(day)}</legend>
          <div className="visit-time__times">
            {times.map(option => (
              <label key={option.id} className="visit-time__option">
                <input type="radio" name="time" checked={time === option.id} disabled={option.full} onChange={() => onChange({ day, time: option.id })} />
                <span>{option.id}</span>
                {option.full && <small>Full</small>}
              </label>
            ))}
          </div>
          {timeProblem && <p id={`${id}-time`} className="hint" aria-live="polite">{timeProblem}</p>}
        </fieldset>
      )}
    </>
  )
}
