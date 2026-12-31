import type { Artwork } from '../../art'
import { Component, input, output } from '@angular/core'
import { artImage } from '../../art'

@Component({
  selector: 'app-work-list',
  host: { style: 'display: contents' },
  template: `
    @for (group of groups(); track group.room) {
      <section class="works" [aria-label]="group.room">
        @if (groups().length > 1) {
          <h3 class="works__room">{{ group.room }}</h3>
        }
        <ul>
          @for (work of group.works; track work.slug) {
            <li>
              <button id="work-{{ work.slug }}" type="button" class="works__work" (click)="choose.emit(work)">
                <img [src]="artImage(work.slug)" alt="" [style.background]="work.color">
                <span>
                  <span class="work-title">{{ work.title }}</span>
                  <span class="muted">{{ work.artist }}</span>
                </span>
              </button>
            </li>
          }
        </ul>
      </section>
    }
  `,
})
export class WorkList {
  readonly groups = input.required<{ room: string, works: Artwork[] }[]>()
  readonly choose = output<Artwork>()

  protected readonly artImage = artImage
}
