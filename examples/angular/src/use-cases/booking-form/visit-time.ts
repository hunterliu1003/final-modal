import type { VisitDay } from './booking'
import { Component, computed, input, model } from '@angular/core'
import { formatDay, formatDays, timesOn } from './booking'

let count = 0

@Component({
  selector: 'app-visit-time',
  host: { style: 'display: contents' },
  template: `
    <fieldset class="visit-time" role="radiogroup" aria-required="true" [aria-invalid]="!!dayProblem()" aria-describedby="{{ id }}-day">
      <legend>{{ period() }}</legend>
      <div class="visit-time__days">
        @for (option of days(); track option.id) {
          <label class="visit-time__option">
            <input
              type="radio"
              name="day"
              [value]="option.id"
              [checked]="option.id === day()"
              [disabled]="!option.times.length"
              aria-label="{{ formatDay(option.id) }}{{ option.times.length ? '' : ', closed' }}"
              (change)="pickDay(option.id)"
            >
            <span>{{ formatDay(option.id, { weekday: 'short' }) }}</span>
            <strong>{{ formatDay(option.id, { day: 'numeric' }) }}</strong>
          </label>
        }
      </div>
      @if (!times().length) {
        <p id="{{ id }}-day" class="hint" aria-live="polite">{{ dayProblem() ?? 'Pick a day to see its times.' }}</p>
      }
    </fieldset>

    @if (times().length) {
      <fieldset class="visit-time" role="radiogroup" aria-required="true" [aria-invalid]="!!timeProblem()" aria-describedby="{{ id }}-time">
        <legend>{{ formatDay(day()) }}</legend>
        <div class="visit-time__times">
          @for (option of times(); track option.id) {
            <label class="visit-time__option">
              <input
                type="radio"
                name="time"
                [value]="option.id"
                [checked]="option.id === time()"
                [disabled]="option.full"
                (change)="time.set(option.id)"
              >
              <span>{{ option.id }}</span>
              @if (option.full) {
                <small>Full</small>
              }
            </label>
          }
        </div>
        @if (timeProblem()) {
          <p id="{{ id }}-time" class="hint" aria-live="polite">{{ timeProblem() }}</p>
        }
      </fieldset>
    }
  `,
})
export class VisitTime {
  readonly days = input.required<VisitDay[]>()
  /** What is wrong with the day or the time. */
  readonly dayProblem = input<string>()
  readonly timeProblem = input<string>()
  readonly day = model.required<string>()
  readonly time = model.required<string>()

  protected readonly id = `visit-${++count}`
  protected readonly times = computed(() => timesOn(this.day(), this.days()))
  protected readonly period = computed(() => formatDays(this.days()[0].id, this.days().at(-1)!.id))
  protected readonly formatDay = formatDay

  /** Another day keeps the time, unless it is full. */
  protected pickDay(day: string) {
    this.day.set(day)
    if (!this.times().some(({ id, full }) => id === this.time() && !full))
      this.time.set('')
  }
}
