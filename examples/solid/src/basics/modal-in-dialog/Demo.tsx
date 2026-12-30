import { FinalDialog } from '@final-modal/solid'
import { createSignal, For, Show } from 'solid-js'
import { ConfirmModal } from '../confirm-modal/ConfirmModal'
import './tour-dialog.css'

const tour = [
  { title: 'The Unicorn Rests in a Garden', room: 'West Wing 1' },
  { title: 'Under the Wave off Kanagawa', room: 'East Wing 2' },
  { title: 'Wheat Field with Cypresses', room: 'North Hall 1' },
]

export default function Demo() {
  const [stops, setStops] = createSignal(tour)
  const [tourOpen, setTourOpen] = createSignal(false)
  const [asking, setAsking] = createSignal(false)

  function removeAll() {
    setStops([])
    setAsking(false)
  }

  return (
    <>
      <main class="stage">
        <h1>Your tour</h1>
        <p>{`${stops().length} stops`}</p>
        <button type="button" class="button" onClick={() => setTourOpen(true)}>See the stops</button>
      </main>

      <FinalDialog open={tourOpen()} onOpenChange={setTourOpen} class="tour-dialog" aria-labelledby="tour-title">
        {/** It takes the focus, or the browser would scroll to the first button. */}
        <h2 id="tour-title" tabindex="-1" autofocus>Your tour</h2>
        <Show when={stops().length} fallback={<p class="muted">No stops yet.</p>}>
          <ol>
            <For each={stops()}>
              {stop => (
                <li>
                  <span class="work-title">{stop.title}</span>
                  <span class="muted">{stop.room}</span>
                </li>
              )}
            </For>
          </ol>
        </Show>
        <div class="tour-dialog__buttons">
          <button type="button" class="button" onClick={() => stops().length ? setAsking(true) : setStops(tour)}>
            {stops().length ? 'Remove all stops' : 'Put them back'}
          </button>
          <button type="button" class="button button--primary" onClick={() => setTourOpen(false)}>Done</button>
        </div>
      </FinalDialog>

      <ConfirmModal
        open={asking()}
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
