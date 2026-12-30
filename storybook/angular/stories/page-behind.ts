import { Component, output } from '@angular/core'
import { page } from '../../shared/texts'

@Component({
  selector: 'page-behind',
  template: `
    <main class="page">
      <h1 class="page__title">{{ page.title }}</h1>
      <p class="muted">{{ page.text }}</p>
      <div class="page__bar">
        <button type="button" class="button button--primary" (click)="open.emit()">Open</button>
        <p role="status"><ng-content /></p>
      </div>
      @for (row of page.rows; track row) {
        <label class="page__row">
          <input type="checkbox">
          {{ row }}
        </label>
      }
    </main>
  `,
})
export class PageBehind {
  readonly open = output()
  protected readonly page = page
}
