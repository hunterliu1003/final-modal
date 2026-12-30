import type { Artwork } from '../../art'
import { useLayoutEffect, useRef } from 'react'
import { artImage } from '../../art'
import { rooms } from './plan'

export function WorkDetails({ work }: { work: Artwork }) {
  const { through } = rooms.find(({ name }) => name === work.room)!

  const details = useRef<HTMLElement>(null)
  /** However far the list was scrolled. */
  useLayoutEffect(() => {
    details.current!.parentElement!.scrollTop = 0
  }, [])

  return (
    <article ref={details} className="details">
      <img
        src={artImage(work.slug, 1400)}
        alt={work.title}
        width={work.width}
        height={work.height}
        style={{ background: `${work.color} center / cover url(${artImage(work.slug)})` }}
      />
      <p>{work.note}</p>
      <dl>
        <div>
          <dt>Medium</dt>
          <dd>{work.medium}</dd>
        </div>
        <div>
          <dt>Size</dt>
          <dd>{work.size}</dd>
        </div>
        <div>
          <dt>Route</dt>
          <dd>{['Entrance', ...through, work.room].join(', ')}</dd>
        </div>
      </dl>
    </article>
  )
}
