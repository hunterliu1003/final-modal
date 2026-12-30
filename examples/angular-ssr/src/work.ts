import type { Artwork } from './art'
import { Location } from '@angular/common'
import { afterRenderEffect, Component, computed, ElementRef, inject, input, linkedSignal, ViewEncapsulation } from '@angular/core'
import { RouterLink } from '@angular/router'
import { artImage, artwork } from './art'
import { neighbors, order } from './artwork-page/demo'

@Component({
  selector: 'article[app-work]',
  imports: [RouterLink],
  host: {
    'tabindex': '-1',
    'class': 'work',
    '[attr.data-direction]': 'direction()',
    '[style.--color]': 'work().color',
    '[style.--ratio]': 'work().width + " / " + work().height',
  },
  template: `
    <p class="work__room">
      <i class="icon icon--map-pin"></i>{{ work().room }}
    </p>
    @for (work of [work()]; track work.slug) {
      <div class="work__view">
        <div class="work__wall">
          <img
            class="work__picture"
            fetchpriority="high"
            [src]="artImage(work.slug, 1400)"
            [style.background-image]="'url(' + artImage(work.slug) + ')'"
            [width]="work.width"
            [height]="work.height"
            [alt]="work.title"
          >
        </div>
        <div class="work__label">
          <h2 id="work-title" class="work-title">{{ work.title }}</h2>
          <p class="work__artist">
            {{ work.artist }}<br>
            <span class="muted">{{ work.date }}</span>
          </p>
          <p class="work__note">{{ work.note }}</p>
          <dl class="work__facts">
            <dt class="muted">Medium</dt>
            <dd>{{ work.medium }}</dd>
            <dt class="muted">Size</dt>
            <dd>{{ work.size }}</dd>
          </dl>
        </div>
      </div>
    }
    <nav class="work__bar" aria-label="Works">
      <a routerLink="/works/{{ previous().slug }}" replaceUrl [state]="state()" rel="prev" class="icon-button" aria-label="Previous: {{ previous().title }}" aria-keyshortcuts="ArrowLeft">
        <i class="icon icon--arrow-left"></i>
      </a>
      <p class="work__place muted" role="status">
        <span class="visually-hidden">{{ work().title }}, </span>{{ order.indexOf(work().slug) + 1 }} of {{ order.length }}
      </p>
      <a routerLink="/works/{{ next().slug }}" replaceUrl [state]="state()" rel="next" class="icon-button" aria-label="Next: {{ next().title }}" aria-keyshortcuts="ArrowRight">
        <i class="icon icon--arrow-right"></i>
      </a>
      <button type="button" class="button" (click)="copyLink()">
        <i class="icon" [class]="copied() === 'Copied' ? 'icon--check' : 'icon--link'"></i>
        {{ copied() || 'Copy link' }}
      </button>
      <span class="visually-hidden" role="status">{{ copied() }}</span>
    </nav>
  `,
  styleUrl: './artwork-page/work.css',
  encapsulation: ViewEncapsulation.None,
})
export class Work {
  readonly work = input.required<Artwork>()

  private readonly location = inject(Location)

  protected readonly artImage = artImage
  protected readonly order = order
  protected readonly previous = computed(() => artwork(neighbors(this.work().slug).previous))
  protected readonly next = computed(() => artwork(neighbors(this.work().slug).next))
  /** Which way the visitor went from the last work to this one. */
  protected readonly direction = linkedSignal<Artwork, 'previous' | 'next' | undefined>({
    source: this.work,
    computation: ({ slug }, last) => last && (neighbors(last.source.slug).next === slug ? 'next' : 'previous'),
  })

  /** For Previous and Next: they take the place of this work in the history, where it says whether the list comes before. */
  protected readonly state = linkedSignal({ source: this.work, computation: () => this.location.getState() as object })
  protected readonly copied = linkedSignal({ source: this.work, computation: () => '' })

  constructor() {
    const article = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
    afterRenderEffect(() => {
      /** Not at first: a visitor may have scrolled before the script was there. */
      if (this.work() && this.direction())
        article.parentElement!.scrollTo(0, 0)
    })
  }

  protected async copyLink() {
    this.copied.set('')
    try {
      await navigator.clipboard.writeText(location.href)
      this.copied.set('Copied')
    }
    catch {
      this.copied.set('Could not copy')
    }
  }
}
