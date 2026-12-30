import type { JSX } from '@solidjs/web'
import { For } from 'solid-js'
import { page } from '../../shared/texts'

export function PageBehind(props: { onOpen: () => void, children?: JSX.Element }) {
  return (
    <main class="page">
      <h1 class="page__title">{page.title}</h1>
      <p class="muted">{page.text}</p>
      <div class="page__bar">
        <button type="button" class="button button--primary" onClick={() => props.onOpen()}>Open</button>
        <p role="status">{props.children}</p>
      </div>
      <For each={page.rows}>
        {row => (
          <label class="page__row">
            <input type="checkbox" />
            {row}
          </label>
        )}
      </For>
    </main>
  )
}
