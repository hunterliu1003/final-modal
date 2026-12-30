import type { CSSProperties } from 'react'
import type { Artwork } from '../../art'
import { Fragment } from 'react'
import { artImage } from '../../art'
import { count, worksIn } from './demo'
import { depthOf, drawing, places, rooms, spotOf, viewBox, wayTo } from './plan'

interface FloorPlanProps {
  room?: string
  work?: Artwork
  onChooseRoom: (name: string) => void
  onChooseWork: (work: Artwork) => void
}

export function FloorPlan({ room, work, onChooseRoom, onChooseWork }: FloorPlanProps) {
  return (
    <div className="plan" role="group" aria-label="Floor plan" style={{ '--focus': room ? depthOf(room) : 0 } as CSSProperties}>
      <svg className="plan__drawing" viewBox={viewBox} aria-hidden="true">
        {Object.entries(drawing).map(([part, d]) => <path key={part} className={`plan__${part}`} d={d} />)}
      </svg>
      {work && (
        <svg key={work.slug} className="plan__drawing plan__way" viewBox={viewBox} aria-hidden="true">
          <path pathLength="1" d={wayTo(work.slug, work.room)} />
          <path pathLength="1" d={wayTo(work.slug, work.room)} />
        </svg>
      )}
      {places.map(({ name, x, y }) => (
        <span key={name} className="plan__place" style={{ '--x': x, '--y': y } as CSSProperties}>{name}</span>
      ))}
      {rooms.map(({ name, x, y, width, height }) => (
        <Fragment key={name}>
          <button
            type="button"
            className="plan__room"
            style={{ '--x': x, '--y': y, '--width': width, '--height': height } as CSSProperties}
            aria-label={`${name}, ${count(worksIn(name))}`}
            aria-pressed={name === room}
            onClick={() => onChooseRoom(name)}
          >
            {name}
          </button>
          {worksIn(name).map((spot) => {
            const [x, y] = spotOf(spot.slug)
            return (
              <button
                key={spot.slug}
                type="button"
                className="plan__spot"
                style={{ '--x': x, '--y': y } as CSSProperties}
                aria-label={`${spot.title}, ${spot.artist}`}
                aria-current={spot.slug === work?.slug}
                onClick={() => onChooseWork(spot)}
              >
                <img src={artImage(spot.slug)} alt="" style={{ background: spot.color }} />
              </button>
            )
          })}
        </Fragment>
      ))}
    </div>
  )
}
