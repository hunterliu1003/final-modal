import type { FinalDialogProps } from '@final-modal/react'
import type { ReactNode } from 'react'
import { FinalDialog } from '@final-modal/react'
import { useState } from 'react'
import { texts } from '../../shared/texts'
import { PageBehind } from './PageBehind'

interface DialogPageProps extends FinalDialogProps {
  name: string
  buttons?: ReactNode
}

export function DialogPage({ name, buttons, onOpenChange, ...props }: DialogPageProps) {
  const [open, setOpen] = useState(true)

  return (
    <>
      <PageBehind onOpen={() => setOpen(true)} />
      <FinalDialog
        {...props}
        open={open}
        onOpenChange={(open) => {
          setOpen(open)
          onOpenChange?.(open)
        }}
        className="card"
        aria-labelledby="dialog-title"
      >
        {({ close }) => (
          <>
            <h2 id="dialog-title" className="modal__title">{name}</h2>
            <p className="modal__text">{texts[name]}</p>
            <div className="modal__buttons">
              {buttons}
              <button type="button" className="button" onClick={close}>Close</button>
            </div>
          </>
        )}
      </FinalDialog>
    </>
  )
}
