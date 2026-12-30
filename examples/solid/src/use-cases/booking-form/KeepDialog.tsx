import type { ModalLifecycleProps } from '@final-modal/solid'
import { FinalModal } from '@final-modal/solid'
import { createUniqueId, omit } from 'solid-js'

interface KeepDialogProps extends ModalLifecycleProps {
  onKeep: () => void
  onDiscard: () => void
}

export function KeepDialog(props: KeepDialogProps) {
  const rest = omit(props, 'onKeep', 'onDiscard')
  const id = createUniqueId()

  return (
    <FinalModal
      {...rest}
      class="keep"
      overlayClass="keep__overlay"
      contentClass="keep__content"
      overlayTransition="steps-overlay"
      contentTransition="keep"
      focusTrap={{ initialFocus: '.button' }}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
    >
      {({ close }) => (
        <>
          <h2 id={`${id}-title`}>Keep this booking for later?</h2>
          <p id={`${id}-text`} class="muted">Nothing is booked yet. What you entered stays while this page is open.</p>
          <button type="button" class="button button--primary" onClick={() => props.onKeep()}>Keep for later</button>
          <button type="button" class="button" onClick={close}>Go on booking</button>
          <button type="button" class="button keep__discard" onClick={() => props.onDiscard()}>Discard</button>
        </>
      )}
    </FinalModal>
  )
}
