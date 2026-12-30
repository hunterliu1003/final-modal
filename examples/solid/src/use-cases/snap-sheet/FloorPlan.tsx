import type { Artwork } from '../../art'
import { For, Show } from 'solid-js'
import { artImage } from '../../art'
import { count, worksIn } from './demo'
import { depthOf, drawing, places, rooms, spotOf, viewBox, wayTo } from './plan'

interface FloorPlanProps {
  room: string | undefined
  work: Artwork | undefined
  onChooseRoom: (name: string) => void
  onChooseWork: (work: Artwork) => void
}

export function FloorPlan(props: FloorPlanProps) {
  return (
    <div class="plan" role="group" aria-label="Floor plan" style={{ '--focus': props.room ? depthOf(props.room) : 0 }}>
      <svg class="plan__drawing" viewBox={viewBox} aria-hidden="true">
        <For each={Object.entries(drawing)}>
          {([part, d]) => <path class={`plan__${part}`} d={d} />}
        </For>
      </svg>
      <Show when={props.work} keyed>
        {work => (
          <svg class="plan__drawing plan__way" viewBox={viewBox} aria-hidden="true">
            <path pathLength="1" d={wayTo(work.slug, work.room)} />
            <path pathLength="1" d={wayTo(work.slug, work.room)} />
          </svg>
        )}
      </Show>
      <For each={places}>
        {({ name, x, y }) => <span class="plan__place" style={{ '--x': x, '--y': y }}>{name}</span>}
      </For>
      <For each={rooms}>
        {({ name, x, y, width, height }) => (
          <>
            <button
              type="button"
              class="plan__room"
              style={{ '--x': x, '--y': y, '--width': width, '--height': height }}
              aria-label={`${name}, ${count(worksIn(name))}`}
              aria-pressed={name === props.room ? 'true' : 'false'}
              onClick={() => props.onChooseRoom(name)}
            >
              {name}
            </button>
            <For each={worksIn(name)}>
              {spot => (
                <button
                  type="button"
                  class="plan__spot"
                  style={{ '--x': spotOf(spot.slug)[0], '--y': spotOf(spot.slug)[1] }}
                  aria-label={`${spot.title}, ${spot.artist}`}
                  aria-current={spot.slug === props.work?.slug ? 'true' : 'false'}
                  onClick={() => props.onChooseWork(spot)}
                >
                  <img src={artImage(spot.slug)} alt="" style={{ background: spot.color }} />
                </button>
              )}
            </For>
          </>
        )}
      </For>
    </div>
  )
}
