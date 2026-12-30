import { artImage } from '../../art'
import { CopyButton } from './CopyButton'
import { citation, link, work } from './demo'

export function ShareWork() {
  return (
    <div className="share">
      <figure className="share__card">
        <img src={artImage(work.slug, 1400)} alt="" />
        <figcaption>
          <span className="work-title">{work.title}</span>
          <span className="muted">{link.replace('https://', '')}</span>
        </figcaption>
      </figure>
      <CopyButton primary text={link} label="Copy link" />
      <div className="share__citation">
        <h3>Citation</h3>
        <p>
          <span className="work-title">{work.title}</span>
          {citation.slice(work.title.length)}
        </p>
        <CopyButton text={citation} label="Copy citation" />
      </div>
    </div>
  )
}
