import type { Artwork } from '../../art'
import { For, Show } from 'solid-js'
import { artImage } from '../../art'

interface WorkListProps {
  groups: { room: string, works: Artwork[] }[]
  onChoose: (work: Artwork) => void
}

export function WorkList(props: WorkListProps) {
  return (
    <For each={props.groups}>
      {({ room, works }) => (
        <section class="works" aria-label={room}>
          <Show when={props.groups.length > 1}>
            <h3 class="works__room">{room}</h3>
          </Show>
          <ul>
            <For each={works}>
              {work => (
                <li>
                  <button id={`work-${work.slug}`} type="button" class="works__work" onClick={() => props.onChoose(work)}>
                    <img src={artImage(work.slug)} alt="" style={{ background: work.color }} />
                    <span>
                      <span class="work-title">{work.title}</span>
                      <span class="muted">{work.artist}</span>
                    </span>
                  </button>
                </li>
              )}
            </For>
          </ul>
        </section>
      )}
    </For>
  )
}
