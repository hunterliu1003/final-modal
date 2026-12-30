import type { Command } from './commands'
import type { Sorting } from './demo'
import { useModal } from '@final-modal/solid'
import { createEffect, createMemo, createSignal, createStore, For, onSettled, Show } from 'solid-js'
import { artImage, artworks } from '../../art'
import { CommandPalette } from './CommandPalette'
import { commandsFor, shortcut, sortings, sortWorks } from './demo'
import './demo.css'

export default function Demo() {
  const [works, setWorks] = createStore(artworks)
  const [sorting, setSorting] = createSignal<Sorting>('title')
  const sorted = createMemo(() => sortWorks(works, sorting()))
  const [selected, setSelected] = createSignal<string>()

  const palette = useModal({
    component: CommandPalette,
    props: { placeholder: 'Search or run a command', onRun: run },
  })

  /** It keeps the commands that it opens with: those for another work would show while it leaves. */
  const open = () => palette.open({ groups: commandsFor(selected()) })

  function run({ id, label }: Command) {
    const [action, value] = id.split(':')
    const isSelected = ({ slug }: { slug: string }) => slug === selected()
    if (action === 'select') {
      setSelected(value)
      say(`Selected ${label}`)
    }
    else if (action === 'sort') {
      setSorting(value as Sorting)
      say(`Sorted by ${label.toLowerCase()}`)
    }
    else if (action === 'theme') {
      document.documentElement.dataset.theme = value
      say(`Theme: ${label.toLowerCase()}`)
    }
    else if (action === 'move') {
      setWorks((draft) => {
        draft.find(isSelected)!.room = value!
      })
      say(`Moved ${works.find(isSelected)!.title} to ${label}`)
    }
    else if (action === 'favorite') {
      say(`Added ${works.find(isSelected)!.title} to favorites`)
    }
  }

  const [message, setMessage] = createSignal<{ text: string }>()
  const say = (text: string) => setMessage({ text })
  createEffect(message, (message) => {
    if (message) {
      const timer = setTimeout(setMessage, 4000, undefined)
      return () => clearTimeout(timer)
    }
  })

  function onKeyDown(event: KeyboardEvent) {
    if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey) {
      event.preventDefault()
      open()
    }
  }

  onSettled(() => {
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  return (
    <div class="collection">
      <header class="collection__bar">
        <span class="collection__name">Atrium</span>
        <button type="button" class="collection__search" onClick={open}>
          <i class="icon icon--search" />
          <span>Search the collection</span>
          <kbd class="kbd">{shortcut}</kbd>
        </button>
      </header>

      <main>
        <div class="collection__title">
          <h1>Collection</h1>
          <span class="muted">{`${works.length} works, by ${sortings[sorting()].toLowerCase()}`}</span>
        </div>
        <ul class="collection__works">
          <For each={sorted()}>
            {work => (
              <li>
                <button id={work.slug} type="button" class="collection__work" aria-pressed={work.slug === selected() ? 'true' : 'false'} onClick={() => setSelected(work.slug)}>
                  <img src={artImage(work.slug)} alt="" style={{ background: work.color }} />
                  <span class="work-title">{work.title}</span>
                  <span>{work.artist}</span>
                  <span class="muted">{work.room}</span>
                </button>
              </li>
            )}
          </For>
        </ul>
      </main>

      <div class="collection__status" role="status">
        {/** A new element for each: that is how the same text is said once more. */}
        <Show when={message()} keyed>
          {({ text }) => <p class="collection__message">{text}</p>}
        </Show>
      </div>
    </div>
  )
}
