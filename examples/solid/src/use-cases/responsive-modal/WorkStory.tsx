import { For } from 'solid-js'
import { hunt, mysteries } from './demo'

export function WorkStory() {
  return (
    <div class="story">
      <ol>
        <For each={hunt}>
          {({ title, text }) => (
            <li>
              <h3 class="work-title">{title}</h3>
              <p>{text}</p>
            </li>
          )}
        </For>
      </ol>
      <For each={mysteries}>
        {({ title, text }) => (
          <div>
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
        )}
      </For>
    </div>
  )
}
