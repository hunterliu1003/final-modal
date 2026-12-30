import { FinalDialog } from '@final-modal/solid'
import { createSignal, For } from 'solid-js'
import { hours } from './hours'
import './hours-dialog.css'

export default function Demo() {
  const [open, setOpen] = createSignal(false)
  const [remind, setRemind] = createSignal(false)

  return (
    <>
      <main class="stage">
        <h1>Come and see us</h1>
        <p role="status">{remind() ? 'We remind you 30 minutes before we close.' : 'We are open six days a week.'}</p>
        <button type="button" class="button" onClick={() => setOpen(true)}>Opening hours</button>
      </main>

      <FinalDialog
        open={open()}
        onOpenChange={setOpen}
        class="hours-dialog"
        closedby="any"
        aria-labelledby="hours-title"
        onClose={({ currentTarget: dialog }) => {
          if (dialog.returnValue)
            setRemind(dialog.returnValue === 'yes')
          /** The browser keeps it, also when Esc closes the dialog the next time. */
          dialog.returnValue = ''
        }}
      >
        {/** It takes the focus, or the browser would scroll to the first button. */}
        <h2 id="hours-title" tabindex="-1" autofocus>Opening hours</h2>
        <dl>
          <For each={hours}>
            {row => (
              <div>
                <dt>{row.days}</dt>
                <dd>{row.open}</dd>
              </div>
            )}
          </For>
        </dl>
        <form method="dialog">
          <p>Shall we remind you before we close?</p>
          <div class="hours-dialog__buttons">
            <button class="button" value="no">No, thanks</button>
            <button class="button button--primary" value="yes">Remind me</button>
          </div>
        </form>
      </FinalDialog>
    </>
  )
}
