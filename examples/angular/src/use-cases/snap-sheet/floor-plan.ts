import type { Artwork } from '../../art'
import { Component, computed, input, output } from '@angular/core'
import { artImage } from '../../art'
import { count, worksIn } from './data'
import { depthOf, drawing, places, rooms, spotOf, viewBox, wayTo } from './plan'

@Component({
  selector: 'app-floor-plan',
  host: { 'class': 'plan', 'role': 'group', 'aria-label': 'Floor plan', '[style.--focus]': 'depth()' },
  template: `
    <svg class="plan__drawing" [attr.viewBox]="viewBox" aria-hidden="true">
      @for (part of drawing; track part.name) {
        <path class="plan__{{ part.name }}" [attr.d]="part.d" />
      }
    </svg>
    @if (work(); as shown) {
      <!-- A list, for each work to have a line of its own, which draws itself. -->
      @for (work of [shown]; track work.slug) {
        <svg class="plan__drawing plan__way" [attr.viewBox]="viewBox" aria-hidden="true">
          <path pathLength="1" [attr.d]="wayTo(work.slug, work.room)" />
          <path pathLength="1" [attr.d]="wayTo(work.slug, work.room)" />
        </svg>
      }
    }
    @for (place of places; track place.name) {
      <span class="plan__place" [style.--x]="place.x" [style.--y]="place.y">{{ place.name }}</span>
    }
    @for (place of rooms; track place.name) {
      <button
        type="button"
        class="plan__room"
        [style.--x]="place.x"
        [style.--y]="place.y"
        [style.--width]="place.width"
        [style.--height]="place.height"
        aria-label="{{ place.name }}, {{ count(worksIn(place.name)) }}"
        [aria-pressed]="place.name === room()"
        (click)="chooseRoom.emit(place.name)"
      >{{ place.name }}</button>
      @for (spot of worksIn(place.name); track spot.slug) {
        <button
          type="button"
          class="plan__spot"
          [style.--x]="spotOf(spot.slug)[0]"
          [style.--y]="spotOf(spot.slug)[1]"
          aria-label="{{ spot.title }}, {{ spot.artist }}"
          [aria-current]="spot.slug === work()?.slug"
          (click)="chooseWork.emit(spot)"
        >
          <img [src]="artImage(spot.slug)" alt="" [style.background]="spot.color">
        </button>
      }
    }
  `,
})
export class FloorPlan {
  readonly room = input<string>()
  readonly work = input<Artwork>()
  readonly chooseRoom = output<string>()
  readonly chooseWork = output<Artwork>()

  protected readonly viewBox = viewBox
  protected readonly drawing = Object.entries(drawing).map(([name, d]) => ({ name, d }))
  protected readonly places = places
  protected readonly rooms = rooms
  protected readonly artImage = artImage
  protected readonly count = count
  protected readonly worksIn = worksIn
  protected readonly spotOf = spotOf
  protected readonly wayTo = wayTo
  protected readonly depth = computed(() => {
    const room = this.room()
    return room ? depthOf(room) : 0
  })
}
