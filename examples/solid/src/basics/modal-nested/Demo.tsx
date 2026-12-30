import { FinalModal, useModals } from '@final-modal/solid'
import { createSignal, For } from 'solid-js'
import { ConfirmModal } from '../confirm-modal/ConfirmModal'
import './pick-a-time.css'

export default function Demo() {
  const [time, setTime] = createSignal('12:00')
  const [group, setGroup] = createSignal(false)
  const [timesOpen, setTimesOpen] = createSignal(false)
  const [rateOpen, setRateOpen] = createSignal(false)
  const modals = useModals()

  function takeGroupRate() {
    setGroup(true)
    modals.closeAll()
  }

  return (
    <>
      <main class="stage">
        <h1>Friday, May 14</h1>
        <p>{`You come at ${time()}${group() ? ', with a group' : ''}.`}</p>
        <button type="button" class="button" onClick={() => setTimesOpen(true)}>Change the time</button>
      </main>

      <FinalModal
        open={timesOpen()}
        onOpenChange={setTimesOpen}
        class="time"
        overlayClass="time__overlay"
        contentClass="time__content"
        overlayTransition="time"
        contentTransition="time"
        aria-labelledby="time-title"
      >
        <h2 id="time-title">When do you come?</h2>
        <p>The rooms are quiet until noon, and fill up after lunch.</p>
        <fieldset class="time__options" aria-labelledby="time-title">
          <For each={['10:00', '12:00', '14:00', '16:00']}>
            {option => (
              <label>
                <input type="radio" name="time" checked={time() === option} onChange={() => setTime(option)} />
                {option}
              </label>
            )}
          </For>
        </fieldset>
        <div class="time__buttons">
          <button type="button" class="button" onClick={() => group() ? setGroup(false) : setRateOpen(true)}>
            {group() ? 'Drop the group rate' : 'Coming as a group?'}
          </button>
          <button type="button" class="button button--primary" onClick={() => setTimesOpen(false)}>Done</button>
        </div>
      </FinalModal>

      <ConfirmModal
        open={rateOpen()}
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
