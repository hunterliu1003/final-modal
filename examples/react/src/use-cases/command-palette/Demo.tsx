import type { Command } from './commands'
import type { Sorting } from './demo'
import { useModal } from '@final-modal/react'
import { useEffect, useEffectEvent, useState } from 'react'
import { artImage, artworks } from '../../art'
import { CommandPalette } from './CommandPalette'
import { commandsFor, shortcut, sortings, sortWorks } from './demo'
import './demo.css'

export default function Demo() {
  const [works, setWorks] = useState(artworks)
  const [sorting, setSorting] = useState<Sorting>('title')
  const [selected, setSelected] = useState<string>()
  const [message, setMessage] = useState<{ text: string, count: number }>()

  const { open } = useModal({
    component: CommandPalette,
    props: { placeholder: 'Search or run a command', onRun: run },
  })

  /** It keeps the commands that it opens with: those for another work would show while it leaves. */
  function openPalette() {
    open({ groups: commandsFor(selected) })
  }

  function run({ id, label }: Command) {
    const [action, value] = id.split(':')
    const title = works.find(({ slug }) => slug === selected)?.title
    if (action === 'select') {
      setSelected(value)
      say(`Selected ${label}`)
    }
    else if (action === 'sort') {
      setSorting(value as Sorting)
      say(`Sorted by ${label.toLowerCase()}`)
    }
    else if (action === 'theme') {
      document.documentElement.setAttribute('data-theme', value!)
      say(`Theme: ${label.toLowerCase()}`)
    }
    else if (action === 'move') {
      setWorks(works.map(work => work.slug === selected ? { ...work, room: value! } : work))
      say(`Moved ${title} to ${label}`)
    }
    else if (action === 'favorite') {
      say(`Added ${title} to favorites`)
    }
  }

  function say(text: string) {
    setMessage(last => ({ text, count: last ? last.count + 1 : 0 }))
  }

  useEffect(() => {
    const timer = setTimeout(setMessage, 4000, undefined)
    return () => clearTimeout(timer)
  }, [message])

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey) {
      event.preventDefault()
      openPalette()
    }
  })

  useEffect(() => {
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <div className="collection">
      <header className="collection__bar">
        <span className="collection__name">Atrium</span>
        <button type="button" className="collection__search" onClick={openPalette}>
          <i className="icon icon--search" />
          <span>Search the collection</span>
          <kbd className="kbd">{shortcut}</kbd>
        </button>
      </header>

      <main>
        <div className="collection__title">
          <h1>Collection</h1>
          <span className="muted">{`${works.length} works, by ${sortings[sorting].toLowerCase()}`}</span>
        </div>
        <ul className="collection__works">
          {sortWorks(works, sorting).map(work => (
            <li key={work.slug}>
              <button id={work.slug} type="button" className="collection__work" aria-pressed={work.slug === selected} onClick={() => setSelected(work.slug)}>
                <img src={artImage(work.slug)} alt="" style={{ background: work.color }} />
                <span className="work-title">{work.title}</span>
                <span>{work.artist}</span>
                <span className="muted">{work.room}</span>
              </button>
            </li>
          ))}
        </ul>
      </main>

      <div className="collection__status" role="status">
        {/** A new element for each: that is how the same text is said once more. */}
        {message && <p key={message.count} className="collection__message">{message.text}</p>}
      </div>
    </div>
  )
}
