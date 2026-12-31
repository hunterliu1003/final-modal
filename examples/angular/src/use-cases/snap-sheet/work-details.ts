import type { Artwork } from '../../art'
import { afterNextRender, Component, computed, ElementRef, inject, input } from '@angular/core'
import { artImage } from '../../art'
import { rooms } from './plan'

@Component({
  selector: 'app-work-details',
  host: { style: 'display: contents' },
  template: `
    <article class="details">
      <img
        [src]="artImage(work().slug, 1400)"
        [alt]="work().title"
        [width]="work().width"
        [height]="work().height"
        style.background="{{ work().color }} center / cover url({{ artImage(work().slug) }})"
      >
      <p>{{ work().note }}</p>
      <dl>
        <div>
          <dt>Medium</dt>
          <dd>{{ work().medium }}</dd>
        </div>
        <div>
          <dt>Size</dt>
          <dd>{{ work().size }}</dd>
        </div>
        <div>
          <dt>Route</dt>
          <dd>{{ route() }}</dd>
        </div>
      </dl>
    </article>
  `,
})
export class WorkDetails {
  readonly work = input.required<Artwork>()

  protected readonly artImage = artImage
  protected readonly route = computed(() => {
    const { room } = this.work()
    const { through } = rooms.find(({ name }) => name === room)!
    return ['Entrance', ...through, room].join(', ')
  })

  constructor() {
    const { nativeElement } = inject<ElementRef<HTMLElement>>(ElementRef)
    /** However far the list was scrolled. */
    afterNextRender(() => nativeElement.parentElement!.scrollTop = 0)
  }
}
