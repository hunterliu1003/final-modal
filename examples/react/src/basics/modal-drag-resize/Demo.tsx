import type { CSSProperties } from 'react'
import { FinalModal } from '@final-modal/react'
import { useCallback, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { makeMovable } from './movable'
import './notes-window.css'

const works = [
  { title: 'Irises at Yatsuhashi', image: 'art/irises-at-yatsuhashi-1400.webp' },
  { title: 'Wheat Field with Cypresses', image: 'art/wheat-field-with-cypresses-1400.webp' },
  { title: 'The Harvesters', image: 'art/harvesters-1400.webp' },
]

export default function Demo() {
  const [index, setIndex] = useState(0)
  const work = works[index % works.length]

  const [open, setOpen] = useState(false)
  const [place, setPlace] = useState({ x: 24, y: 24 })
  const [notes, setNotes] = useState('')

  const opener = useRef<HTMLButtonElement>(null)
  const field = useRef<HTMLTextAreaElement>(null)

  /** Not inline: React would run a new function with every render, also in the middle of a drag. */
  const movable = useCallback((bar: HTMLButtonElement) => makeMovable(bar, (place) => {
    /** React renders a move of the pointer after the next frame, and the window would trail behind. */
    flushSync(() => setPlace(place))
  }), [])

  return (
    <>
      <main className="stage">
        <img className="work" src={work.image} alt="" />
        <h1 className="work-title">{work.title}</h1>
        <div className="work__buttons">
          <button ref={opener} type="button" className="button" aria-pressed={open} onClick={() => setOpen(!open)}>
            <i className="icon icon--sticky-note" />
            Notes
          </button>
          <button type="button" className="button" onClick={() => setIndex(index + 1)}>Next work</button>
        </div>
      </main>

      {/** Without a focus trap, the focus is yours to move. */}
      <FinalModal
        open={open}
        onOpenChange={setOpen}
        keepMounted
        background="interactive"
        focusTrap={false}
        lockScroll={false}
        hideOverlay
        contentClassName="notes__content"
        contentTransition="notes"
        contentStyle={{ '--x': `${place.x}px`, '--y': `${place.y}px` } as CSSProperties}
        aria-label="Notes"
        onOpened={() => field.current!.focus()}
        onClosed={() => opener.current!.focus()}
      >
        {/** Without a tabindex, Safari gives a button that is pressed no focus. The arrow keys need it. */}
        <button ref={movable} type="button" tabIndex={0} className="notes__bar" aria-label="Notes, move with the arrow keys">Notes</button>
        <button type="button" className="icon-button" aria-label="Close" onClick={() => setOpen(false)}>
          <i className="icon icon--x" />
        </button>
        <textarea
          ref={field}
          aria-label="Your notes"
          placeholder="What do you see?"
          value={notes}
          onChange={event => setNotes(event.target.value)}
        />
      </FinalModal>
    </>
  )
}
