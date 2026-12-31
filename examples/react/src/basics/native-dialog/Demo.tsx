import type { SyntheticEvent } from 'react'
import { FinalDialog } from '@final-modal/react'
import { useState } from 'react'
import { hours } from './hours'
import './hours-dialog.css'

export default function Demo() {
  const [open, setOpen] = useState(false)
  const [remind, setRemind] = useState(false)

  function onClose({ currentTarget: dialog }: SyntheticEvent<HTMLDialogElement>) {
    if (dialog.returnValue)
      setRemind(dialog.returnValue === 'yes')
    /** The browser keeps it, also when Esc closes the dialog the next time. */
    dialog.returnValue = ''
  }

  return (
    <>
      <main className="stage">
        <h1>Come and see us</h1>
        <p role="status">{remind ? 'We remind you 30 minutes before we close.' : 'We are open six days a week.'}</p>
        <button type="button" className="button" onClick={() => setOpen(true)}>Opening hours</button>
      </main>

      <FinalDialog open={open} onOpenChange={setOpen} className="hours-dialog" closedby="any" aria-labelledby="hours-title" onClose={onClose}>
        {/** It takes the focus, or the browser would scroll to the first button. React has no `autoFocus` for a heading. */}
        <h2 ref={title => title?.setAttribute('autofocus', '')} id="hours-title" tabIndex={-1}>Opening hours</h2>
        <dl>
          {hours.map(({ days, open }) => (
            <div key={days}>
              <dt>{days}</dt>
              <dd>{open}</dd>
            </div>
          ))}
        </dl>
        <form method="dialog">
          <p>Shall we remind you before we close?</p>
          <div className="hours-dialog__buttons">
            <button className="button" value="no">No, thanks</button>
            <button className="button button--primary" value="yes">Remind me</button>
          </div>
        </form>
      </FinalDialog>
    </>
  )
}
