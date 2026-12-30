import { Component, inject, RESPONSE_INIT, ViewEncapsulation } from '@angular/core'
import { RouterLink } from '@angular/router'

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <div class="collection">
      <header class="collection__name">Atrium</header>
      <main class="nothing">
        <div class="nothing__place"></div>
        <div>
          <h1>Nothing hangs here</h1>
          <p>There is no work at this address. Maybe a piece of the link got lost, or the work is on loan.</p>
          <a routerLink="/" class="button">
            <i class="icon icon--arrow-left"></i>
            Back to the collection
          </a>
        </div>
      </main>
    </div>
  `,
  styleUrl: './artwork-page/demo.css',
  encapsulation: ViewEncapsulation.None,
})
export class NotFound {
  constructor() {
    const response = inject(RESPONSE_INIT, { optional: true })
    if (response)
      response.status = 404
  }
}
