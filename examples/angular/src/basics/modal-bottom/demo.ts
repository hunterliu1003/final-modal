import { Component, computed, signal, ViewEncapsulation } from '@angular/core'
import { FinalModal, FinalModalContent } from '@final-modal/angular'
import { periods, places, works } from './works'

@Component({
  selector: 'app-demo',
  imports: [FinalModal, FinalModalContent],
  template: `
    <main class="stage">
      <h1>{{ found() }}</h1>
      <p>{{ period() || 'Any time' }}, {{ place() || 'anywhere' }}</p>
      <button type="button" class="button" (click)="open.set(true)"><i class="icon icon--filter"></i>Filter</button>
    </main>

    <final-modal
      [(open)]="open"
      class="filter"
      overlayClass="filter__overlay"
      contentClass="filter__content"
      overlayTransition="filter"
      contentTransition="filter"
      swipeToClose="down"
      aria-labelledby="filter-title"
    >
      <ng-container *finalModalContent>
        <div class="filter__handle"></div>
        <h2 id="filter-title">Filter</h2>
        <div class="filter__options">
          <fieldset>
            <legend>Period</legend>
            <div>
              @for (option of periods; track option) {
                <label><input type="radio" name="period" [value]="option" [checked]="option === period()" (change)="period.set(option)">{{ option || 'Any time' }}</label>
              }
            </div>
          </fieldset>
          <fieldset>
            <legend>Place</legend>
            <div>
              @for (option of places; track option) {
                <label><input type="radio" name="place" [value]="option" [checked]="option === place()" (change)="place.set(option)">{{ option || 'Anywhere' }}</label>
              }
            </div>
          </fieldset>
        </div>
        <button type="button" class="button button--primary" (click)="open.set(false)">Show {{ found() }}</button>
      </ng-container>
    </final-modal>
  `,
  styleUrl: './filter-sheet.css',
  encapsulation: ViewEncapsulation.None,
})
export class Demo {
  protected readonly periods = ['', ...periods]
  protected readonly places = ['', ...places]
  protected readonly open = signal(false)
  protected readonly period = signal('')
  protected readonly place = signal('')

  protected readonly found = computed(() => {
    const period = this.period()
    const place = this.place()
    const { length } = works.filter(work => (!period || work.period === period) && (!place || work.place === place))
    return length === 1 ? '1 work' : `${length} works`
  })
}
