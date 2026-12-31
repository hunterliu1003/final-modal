import { FinalModal, useModals } from '@final-modal/react'
import { useState } from 'react'
import { ConfirmModal } from '../confirm-modal/ConfirmModal'
import './pick-a-time.css'

export default function Demo() {
  const [time, setTime] = useState('12:00')
  const [group, setGroup] = useState(false)
  const [timesOpen, setTimesOpen] = useState(false)
  const [rateOpen, setRateOpen] = useState(false)
  const { closeAll } = useModals()

  function takeGroupRate() {
    setGroup(true)
    closeAll()
  }

  return (
    <>
      <main className="stage">
        <h1>Friday, May 14</h1>
        <p>{`You come at ${time}${group ? ', with a group' : ''}.`}</p>
        <button type="button" className="button" onClick={() => setTimesOpen(true)}>Change the time</button>
      </main>

      <FinalModal
        open={timesOpen}
        onOpenChange={setTimesOpen}
        className="time"
        overlayClassName="time__overlay"
        contentClassName="time__content"
        overlayTransition="time"
        contentTransition="time"
        aria-labelledby="time-title"
      >
        <h2 id="time-title">When do you come?</h2>
        <p>The rooms are quiet until noon, and fill up after lunch.</p>
        <fieldset className="time__options" aria-labelledby="time-title">
          {['10:00', '12:00', '14:00', '16:00'].map(option => (
            <label key={option}>
              <input type="radio" name="time" checked={time === option} onChange={() => setTime(option)} />
              {option}
            </label>
          ))}
        </fieldset>
        <div className="time__buttons">
          <button type="button" className="button" onClick={() => group ? setGroup(false) : setRateOpen(true)}>
            {group ? 'Drop the group rate' : 'Coming as a group?'}
          </button>
          <button type="button" className="button button--primary" onClick={() => setTimesOpen(false)}>Done</button>
        </div>
      </FinalModal>

      <ConfirmModal
        open={rateOpen}
        onOpenChange={setRateOpen}
        title="Group rate"
        text="From ten people on, a ticket is €14 instead of €18, and a guide shows you around."
        yes="Take the group rate"
        no="Back"
        onConfirm={takeGroupRate}
      />
    </>
  )
}
