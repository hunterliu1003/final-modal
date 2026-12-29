import type { FinalModalProps } from '@final-modal/react'
import type { ReactNode } from 'react'
import { FinalModal } from '@final-modal/react'
import { useState } from 'react'
import { texts } from '../../shared/texts'
import { PageBehind } from './PageBehind'

export interface ModalPageProps extends FinalModalProps {
  name: string
  status?: string
  buttons?: ReactNode
}

export function ModalPage({ name, status, buttons, onOpenChange, ...props }: ModalPageProps) {
  const [open, setOpen] = useState(true)

  return (
    <>
      <PageBehind onOpen={() => setOpen(true)}>{status}</PageBehind>
      <FinalModal
        {...props}
        open={open}
        onOpenChange={(open) => {
          setOpen(open)
          onOpenChange?.(open)
        }}
        className="modal"
        aria-labelledby="modal-title"
      >
        {({ close }) => (
          <>
            <h2 id="modal-title" className="modal__title">{name}</h2>
            <p className="modal__text">{status ?? texts[name]}</p>
            <label className="modal__field">
              Note
              <input />
            </label>
            <div className="modal__buttons">
              {buttons}
              <button type="button" className="button" onClick={close}>Close</button>
            </div>
          </>
        )}
      </FinalModal>
    </>
  )
}
