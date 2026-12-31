## When the address opens it

Take `open` from the router, and let `openChange` navigate. The modal is then in the HTML of its own address, and the back button closes it:

```ts [filters.ts]
import { Component, inject, input } from '@angular/core'
import { Router, RouterLink } from '@angular/router'
import { FinalModal, FinalModalContent } from '@final-modal/angular'

@Component({
  selector: 'app-filters',
  imports: [FinalModal, FinalModalContent, RouterLink],
  template: `
    <a routerLink="." [queryParams]="{ filters: 'on' }">Filters</a>

    <final-modal [open]="!!filters()" (openChange)="follow($event)" aria-label="Filters">
      <label *finalModalContent><input type="checkbox"> On display</label>
    </final-modal>
  `,
})
export class Filters {
  readonly filters = input<string>()
  private readonly router = inject(Router)

  protected follow(open: boolean) {
    // On the way to another page, whose guard closes the modals of this one.
    if (!open && this.router.currentNavigation())
      return

    this.router.navigate([], {
      queryParams: { filters: open ? 'on' : null },
      queryParamsHandling: 'merge',
      replaceUrl: !open,
    })
  }
}
```

The router fills the input `filters` of a page when it has `withComponentInputBinding()`: `provideRouter(routes, withComponentInputBinding())`.

A page that is prerendered does not know what comes after the `?`. Render it with `RenderMode.Server`, or give the modal a path of its own. The [artwork page](/use-cases/artwork-page) is a whole app that does that.
