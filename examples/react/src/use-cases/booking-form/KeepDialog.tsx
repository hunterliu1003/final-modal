import type { ModalLifecycleProps } from '@final-modal/react'
import { FinalModal } from '@final-modal/react'
import { useId } from 'react'

interface KeepDialogProps extends ModalLifecycleProps {
  onKeep: () => void
  onDiscard: () => void
}

export function KeepDialog({ onKeep, onDiscard, ...props }: KeepDialogProps) {
  const id = useId()

  return (
    <FinalModal
      {...props}
      className="keep"
      overlayClassName="keep__overlay"
      contentClassName="keep__content"
      overlayTransition="steps-overlay"
      contentTransition="keep"
      focusTrap={{ initialFocus: '.button' }}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
    >
      {({ close }) => (
        <>
          <h2 id={`${id}-title`}>Keep this booking for later?</h2>
          <p id={`${id}-text`} className="muted">Nothing is booked yet. What you entered stays while this page is open.</p>
          <button type="button" className="button button--primary" onClick={onKeep}>Keep for later</button>
          <button type="button" className="button" onClick={close}>Go on booking</button>
          <button type="button" className="button keep__discard" onClick={onDiscard}>Discard</button>
        </>
      )}
    </FinalModal>
  )
}
