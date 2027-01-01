import type { ModalLifecycleProps } from '@final-modal/react'
import type { ReactNode } from 'react'
import { FinalModal } from '@final-modal/react'
import { useId, useRef, useSyncExternalStore } from 'react'
import './responsive-modal.css'

interface ResponsiveModalProps extends ModalLifecycleProps {
  title: string
  description?: string
  footer?: ReactNode
  children: ReactNode
}

/** Where it is a dialog, for what CSS cannot decide. */
const wide = () => window.matchMedia('(width >= 40rem)')

function watchWide(onChange: () => void) {
  const query = wide()
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

export function ResponsiveModal({ title, description, footer, children, ...props }: ResponsiveModalProps) {
  const id = useId()
  const body = useRef<HTMLDivElement>(null)
  const isWide = useSyncExternalStore(watchWide, () => wide().matches, () => false)

  return (
    <FinalModal
      {...props}
      className="responsive-modal"
      overlayClassName="responsive-modal__overlay"
      contentClassName="responsive-modal__content"
      overlayTransition="responsive-modal-overlay"
      contentTransition={isWide ? 'responsive-modal-dialog' : 'responsive-modal-sheet'}
      swipeToClose={isWide ? 'none' : 'down'}
      focusTrap={{ initialFocus: () => body.current!.focus({ preventScroll: true }) }}
      aria-labelledby={id}
      aria-describedby={description && `${id}-description`}
    >
      {({ close }) => (
        <>
          <div className="responsive-modal__header">
            <h2 id={id}>{title}</h2>
            {description && <p id={`${id}-description`}>{description}</p>}
            <button type="button" className="icon-button" aria-label="Close" onClick={close}>
              <i className="icon icon--x" />
            </button>
          </div>
          <div ref={body} className="responsive-modal__body" tabIndex={0}>{children}</div>
          {footer && <div className="responsive-modal__footer">{footer}</div>}
        </>
      )}
    </FinalModal>
  )
}
