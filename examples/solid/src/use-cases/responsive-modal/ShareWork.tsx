import { artImage } from '../../art'
import { CopyButton } from './CopyButton'
import { citation, link, work } from './demo'

export function ShareWork() {
  return (
    <div class="share">
      <figure class="share__card">
        <img src={artImage(work.slug, 1400)} alt="" />
        <figcaption>
          <span class="work-title">{work.title}</span>
          <span class="muted">{link.replace('https://', '')}</span>
        </figcaption>
      </figure>
      <CopyButton class="button--primary" text={link} label="Copy link" />
      <div class="share__citation">
        <h3>Citation</h3>
        <p>
          <span class="work-title">{work.title}</span>
          {citation.slice(work.title.length)}
        </p>
        <CopyButton text={citation} label="Copy citation" />
      </div>
    </div>
  )
}
