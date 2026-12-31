import type { Artwork } from './art'
import { Component, ViewEncapsulation } from '@angular/core'
import { RouterLink } from '@angular/router'
import { artImage, artwork } from './art'
import { order, walk } from './artwork-page/demo'
import { WorkModal } from './work-modal'

@Component({
  selector: 'app-collection',
  imports: [RouterLink, WorkModal],
  template: `
    <!-- Before the list, which it covers: without JavaScript, Tab goes to what comes first. -->
    <app-work-modal />
    <div class="collection">
      <header class="collection__name">Atrium</header>
      <main>
        <div class="collection__title">
          <h1>The collection</h1>
          <p>Paintings, prints, a tapestry and one small blue hippopotamus. Open a work to stand in front of it, or send its link to someone who should.</p>
        </div>
        @for (wing of wings; track wing.name) {
          <section class="wing">
            <header>
              <h2>{{ wing.name }}</h2>
              <p class="muted">{{ wing.text }}</p>
            </header>
            <ul class="wing__works">
              @for (work of wing.works; track work.slug) {
                <li [id]="work.slug">
                  <a routerLink="/works/{{ work.slug }}" [state]="{ fromList: true }" class="hanging">
                    <img
                      [attr.loading]="work.slug === first ? 'eager' : 'lazy'"
                      sizes="auto, (min-width: 48rem) 60vw, 90vw"
                      [srcset]="sources(work)"
                      [src]="artImage(work.slug)"
                      [width]="work.width"
                      [height]="work.height"
                      [style.background]="work.color"
                      alt=""
                    >
                    <span class="work-title">{{ work.title }}</span>
                    <span class="muted">{{ work.artist }}, {{ work.date }}</span>
                  </a>
                </li>
              }
            </ul>
          </section>
        }
      </main>
      <footer class="collection__credit muted">
        Atrium is made up, its works are not. They belong to The Metropolitan Museum of Art, which shares these pictures under CC0.
      </footer>
    </div>
  `,
  styleUrl: './artwork-page/demo.css',
  encapsulation: ViewEncapsulation.None,
})
export class Collection {
  protected readonly wings = walk.map(({ wing, text, works }) => ({ name: wing, text, works: works.map(artwork) }))
  protected readonly first = order[0]
  protected readonly artImage = artImage

  /** The files have 640 and 1400 pixels at their longer side. */
  protected sources({ slug, width, height }: Artwork) {
    const small = Math.round(640 * width / Math.max(width, height))
    return `${artImage(slug)} ${small}w, ${artImage(slug, 1400)} ${width}w`
  }
}
