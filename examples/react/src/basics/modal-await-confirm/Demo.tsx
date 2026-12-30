import type { SetStateAction } from 'react'
import { useRef, useState } from 'react'
import { useConfirm } from './useConfirm'
import './your-list.css'

const works = [
  { title: 'Irises', artist: 'Vincent van Gogh', image: 'art/irises-640.webp' },
  { title: 'The Dance Class', artist: 'Edgar Degas', image: 'art/dance-class-640.webp' },
  { title: 'The Harvesters', artist: 'Pieter Bruegel the Elder', image: 'art/harvesters-640.webp' },
]

export default function Demo() {
  const [list, setList] = useState(works)
  const [status, setStatus] = useState('What you want to see on Friday')
  const heading = useRef<HTMLHeadingElement>(null)
  const confirm = useConfirm()

  /** The button that was pressed is gone after this, so the focus moves to the heading. */
  function change(next: SetStateAction<typeof works>, news: string) {
    setList(next)
    setStatus(news)
    heading.current?.focus()
  }

  async function remove(title: string) {
    if (await confirm({
      title: `Remove ${title}?`,
      text: 'You can put it back at any time.',
      yes: 'Remove',
      no: 'Keep it',
      danger: true,
    })) {
      change(list => list.filter(work => work.title !== title), `${title} is off your list.`)
    }
    else {
      setStatus('Your list stays as it is.')
    }
  }

  return (
    <main className="stage">
      <h1 ref={heading} tabIndex={-1}>Your list</h1>
      <p role="status">{status}</p>
      <ul className="your-list">
        {list.map(({ title, artist, image }) => (
          <li key={title}>
            <img src={image} alt="" />
            <div>
              <div className="work-title">{title}</div>
              <div className="muted">{artist}</div>
            </div>
            <button type="button" className="icon-button" aria-label={`Remove ${title}`} onClick={() => remove(title)}>
              <i className="icon icon--trash-2" />
            </button>
          </li>
        ))}
      </ul>
      {list.length < works.length && (
        <button type="button" className="button" onClick={() => change(works, 'Everything is back on your list.')}>
          Put everything back
        </button>
      )}
    </main>
  )
}
