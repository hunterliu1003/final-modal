import type { Artwork } from '../../art'
import { artImage } from '../../art'

interface WorkListProps {
  groups: { room: string, works: Artwork[] }[]
  onChoose: (work: Artwork) => void
}

export function WorkList({ groups, onChoose }: WorkListProps) {
  return groups.map(({ room, works }) => (
    <section key={room} className="works" aria-label={room}>
      {groups.length > 1 && <h3 className="works__room">{room}</h3>}
      <ul>
        {works.map(work => (
          <li key={work.slug}>
            <button id={`work-${work.slug}`} type="button" className="works__work" onClick={() => onChoose(work)}>
              <img src={artImage(work.slug)} alt="" style={{ background: work.color }} />
              <span>
                <span className="work-title">{work.title}</span>
                <span className="muted">{work.artist}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  ))
}
