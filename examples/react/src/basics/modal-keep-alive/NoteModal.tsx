import type { SubmitEvent } from 'react'
import { FinalModal } from '@final-modal/react'
import { useId, useState } from 'react'
import './note.css'

export function NoteModal({ onSend }: { onSend: (note: string) => void }) {
  const id = useId()
  const [note, setNote] = useState('')

  function submit(event: SubmitEvent) {
    event.preventDefault()
    onSend(note)
  }

  return (
    <FinalModal
      className="note"
      overlayClassName="note__overlay"
      contentClassName="note__content"
      overlayTransition="note"
      contentTransition="note"
      focusTrap={{ initialFocus: 'textarea' }}
      aria-labelledby={id}
    >
      {({ close }) => (
        <form onSubmit={submit}>
          <h2 id={id}>A note to the museum</h2>
          <label className="field">
            <span>What did you like, and what not?</span>
            <textarea required value={note} onChange={event => setNote(event.target.value)} />
          </label>
          <div className="note__buttons">
            <button type="button" className="button" onClick={close}>Later</button>
            <button type="submit" className="button button--primary">Send</button>
          </div>
        </form>
      )}
    </FinalModal>
  )
}
