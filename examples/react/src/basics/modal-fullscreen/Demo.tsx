import { FinalModal } from '@final-modal/react'
import { useState } from 'react'
import { work } from './wall-text'
import './wall-text.css'

export default function Demo() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <main className="stage">
        <h1 className="work-title">{work.title}</h1>
        <p>{work.label}</p>
        <button type="button" className="button" onClick={() => setOpen(true)}>Read the wall text</button>
      </main>

      <FinalModal
        open={open}
        onOpenChange={setOpen}
        contentClassName="wall-text"
        contentTransition="wall-text"
        hideOverlay
        aria-labelledby="wall-text-title"
      >
        <img src={work.image} alt={work.alt} />
        <div className="wall-text__text">
          <h2 id="wall-text-title" className="work-title">{work.title}</h2>
          <p className="muted">{work.label}</p>
          {work.text.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
        </div>
        <button type="button" className="icon-button" aria-label="Close" onClick={() => setOpen(false)}>
          <i className="icon icon--x" />
        </button>
      </FinalModal>
    </>
  )
}
