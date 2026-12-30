import type { Artwork } from '../../art'
import { onSettled } from 'solid-js'
import { artImage } from '../../art'
import { rooms } from './plan'

export function WorkDetails(props: { work: Artwork }) {
  const route = () => {
    const { through } = rooms.find(({ name }) => name === props.work.room)!
    return ['Entrance', ...through, props.work.room].join(', ')
  }

  let details!: HTMLElement
  /** However far the list was scrolled. */
  onSettled(() => {
    details.parentElement!.scrollTop = 0
  })

  return (
    <article ref={details} class="details">
      <img
        src={artImage(props.work.slug, 1400)}
        alt={props.work.title}
        width={props.work.width}
        height={props.work.height}
        style={{ background: `${props.work.color} center / cover url(${artImage(props.work.slug)})` }}
      />
      <p>{props.work.note}</p>
      <dl>
        <div>
          <dt>Medium</dt>
          <dd>{props.work.medium}</dd>
        </div>
        <div>
          <dt>Size</dt>
          <dd>{props.work.size}</dd>
        </div>
        <div>
          <dt>Route</dt>
          <dd>{route()}</dd>
        </div>
      </dl>
    </article>
  )
}
