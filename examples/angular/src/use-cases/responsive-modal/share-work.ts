import { Component } from '@angular/core'
import { artImage } from '../../art'
import { CopyButton } from './copy-button'
import { citation, link, work } from './data'

@Component({
  selector: 'app-share-work',
  imports: [CopyButton],
  host: { class: 'share' },
  template: `
    <figure class="share__card">
      <img [src]="image" alt="">
      <figcaption>
        <span class="work-title">{{ work.title }}</span>
        <span class="muted">{{ link.replace('https://', '') }}</span>
      </figcaption>
    </figure>
    <app-copy-button [text]="link" label="Copy link" [primary]="true" />
    <div class="share__citation">
      <h3>Citation</h3>
      <p><span class="work-title">{{ work.title }}</span>{{ citation.slice(work.title.length) }}</p>
      <app-copy-button [text]="citation" label="Copy citation" />
    </div>
  `,
})
export class ShareWork {
  protected readonly image = artImage(work.slug, 1400)
  protected readonly work = work
  protected readonly link = link
  protected readonly citation = citation
}
