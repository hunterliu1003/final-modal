import { FinalDialog } from '@final-modal/react'
import { useState } from 'react'
import { ConfirmModal } from '../confirm-modal/ConfirmModal'
import './tour-dialog.css'

const tour = [
  { title: 'The Unicorn Rests in a Garden', room: 'West Wing 1' },
  { title: 'Under the Wave off Kanagawa', room: 'East Wing 2' },
  { title: 'Wheat Field with Cypresses', room: 'North Hall 1' },
]

export default function Demo() {
  const [stops, setStops] = useState(tour)
  const [tourOpen, setTourOpen] = useState(false)
  const [asking, setAsking] = useState(false)

  function removeAll() {
    setStops([])
    setAsking(false)
  }

  return (
    <>
      <main className="stage">
        <h1>Your tour</h1>
        <p>{`${stops.length} stops`}</p>
        <button type="button" className="button" onClick={() => setTourOpen(true)}>See the stops</button>
      </main>

      <FinalDialog open={tourOpen} onOpenChange={setTourOpen} className="tour-dialog" aria-labelledby="tour-title">
        {/** It takes the focus, or the browser would scroll to the first button. React has no `autoFocus` for a heading. */}
        <h2 ref={title => title?.setAttribute('autofocus', '')} id="tour-title" tabIndex={-1}>Your tour</h2>
        {stops.length
          ? (
              <ol>
                {stops.map(({ title, room }) => (
                  <li key={title}>
                    <span className="work-title">{title}</span>
                    <span className="muted">{room}</span>
                  </li>
                ))}
              </ol>
            )
          : <p className="muted">No stops yet.</p>}
        <div className="tour-dialog__buttons">
          <button type="button" className="button" onClick={() => stops.length ? setAsking(true) : setStops(tour)}>
            {stops.length ? 'Remove all stops' : 'Put them back'}
          </button>
          <button type="button" className="button button--primary" onClick={() => setTourOpen(false)}>Done</button>
        </div>
      </FinalDialog>

      <ConfirmModal
        open={asking}
        onOpenChange={setAsking}
        title="Remove all stops?"
        text="You start again with an empty tour."
        yes="Remove all"
        no="Keep them"
        danger
        onConfirm={removeAll}
      />
    </>
  )
}
