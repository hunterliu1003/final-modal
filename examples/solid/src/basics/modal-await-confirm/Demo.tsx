import { createSignal, For, Show } from 'solid-js'
import { useConfirm } from './useConfirm'
import './your-list.css'

const works = [
  { title: 'Irises', artist: 'Vincent van Gogh', image: 'art/irises-640.webp' },
  { title: 'The Dance Class', artist: 'Edgar Degas', image: 'art/dance-class-640.webp' },
  { title: 'The Harvesters', artist: 'Pieter Bruegel the Elder', image: 'art/harvesters-640.webp' },
]

export default function Demo() {
  const [list, setList] = createSignal(works)
  const [status, setStatus] = createSignal('What you want to see on Friday')
  let heading!: HTMLHeadingElement
  const confirm = useConfirm()

  /** The button that was pressed is gone after this, so the focus moves to the heading. */
  function change(next: typeof works, news: string) {
    setList(next)
    setStatus(news)
    heading.focus()
  }

  async function remove(title: string) {
    if (await confirm({
      title: `Remove ${title}?`,
      text: 'You can put it back at any time.',
      yes: 'Remove',
      no: 'Keep it',
      danger: true,
    })) {
      change(list().filter(work => work.title !== title), `${title} is off your list.`)
    }
    else {
      setStatus('Your list stays as it is.')
    }
  }

  return (
    <main class="stage">
      <h1 ref={heading} tabindex="-1">Your list</h1>
      <p role="status">{status()}</p>
      <ul class="your-list">
        <For each={list()}>
          {work => (
            <li>
              <img src={work.image} alt="" />
              <div>
                <div class="work-title">{work.title}</div>
                <div class="muted">{work.artist}</div>
              </div>
              <button type="button" class="icon-button" aria-label={`Remove ${work.title}`} onClick={() => remove(work.title)}>
                <i class="icon icon--trash-2" />
              </button>
            </li>
          )}
        </For>
      </ul>
      <Show when={list().length < works.length}>
        <button type="button" class="button" onClick={() => change(works, 'Everything is back on your list.')}>
          Put everything back
        </button>
      </Show>
    </main>
  )
}
