import { FinalModal } from '@final-modal/react'
import { useState } from 'react'
import { rules } from './rules'
import './visitor-rules.css'

export default function Demo() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <main className="stage">
        <h1>Before you come</h1>
        <p>Ten short rules keep the art safe, and the rooms pleasant.</p>
        <button type="button" className="button" onClick={() => setOpen(true)}>Visitor rules</button>
        <img className="rules__picture" src="art/harvesters-1400.webp" alt="" />
      </main>

      <FinalModal
        open={open}
        onOpenChange={setOpen}
        className="rules"
        overlayClassName="rules__overlay"
        contentClassName="rules__content"
        overlayTransition="rules"
        contentTransition="rules"
        focusTrap={{ initialFocus: '.rules__text' }}
        aria-labelledby="rules-title"
      >
        <div className="rules__header">
          <h2 id="rules-title">Visitor rules</h2>
          <button type="button" className="icon-button" aria-label="Close" onClick={() => setOpen(false)}>
            <i className="icon icon--x" />
          </button>
        </div>
        {/** It has the focus, so the arrow keys scroll it. */}
        <div className="rules__text" tabIndex={0} role="region" aria-labelledby="rules-title">
          <ol>
            {rules.map(({ title, text }) => (
              <li key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </div>
        <div className="rules__footer">
          <button type="button" className="button button--primary" onClick={() => setOpen(false)}>Got it</button>
        </div>
      </FinalModal>
    </>
  )
}
