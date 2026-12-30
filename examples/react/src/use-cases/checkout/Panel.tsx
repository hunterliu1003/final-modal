import type { ModalLifecycleProps, StoppableEvent } from '@final-modal/react'
import type { CSSProperties, ReactNode } from 'react'
import { FinalModal, useModals } from '@final-modal/react'
import { useId, useRef, useState } from 'react'
import { nudge } from './motion'
import './panel.css'

interface PanelProps extends Pick<ModalLifecycleProps, 'open' | 'onOpenChange'> {
  title: string
  /** What a screen reader says as soon as it changes. */
  status?: string
  /** Meanwhile nothing closes the panel. */
  busy?: boolean
  /** It starts to leave, however it was closed. */
  onClose?: () => void
  footer?: ReactNode
  children: ReactNode
}

export function Panel({ title, status, busy, onClose, footer, children, ...props }: PanelProps) {
  const id = useId()
  const header = useRef<HTMLDivElement>(null)

  /** The place in the stack that it leaves from, once it does. */
  const [left, setLeft] = useState<number>()
  /** How many panels lie on top of this one. One that leaves does not count any more: it has given up its id. */
  const staying = useModals().opened.filter(Boolean)
  const above = left ?? staying.length - 1 - staying.indexOf(id)

  /** To close it while it was busy. Each has the status read again. */
  const [attempts, setAttempts] = useState(0)

  function onBeforeClose(event: StoppableEvent) {
    if (busy) {
      event.stop()
      setAttempts(attempts + 1)
      nudge(header.current!.parentElement!)
      return
    }
    setLeft(above)
    onClose?.()
  }

  return (
    <FinalModal
      {...props}
      modalId={left === undefined ? id : undefined}
      className="panel"
      overlayClassName="panel__overlay"
      contentClassName="panel__content"
      overlayTransition="panel-overlay"
      contentTransition="panel"
      contentStyle={{ '--above': above } as CSSProperties}
      overlayBehavior="persist"
      swipeToClose="right"
      aria-labelledby={`${id}-title`}
      onBeforeOpen={() => setLeft(undefined)}
      onBeforeClose={onBeforeClose}
    >
      {({ close }) => (
        <>
          <div ref={header} className="panel__header">
            <h2 id={`${id}-title`}>{title}</h2>
            <button type="button" className="icon-button" aria-label="Close" onClick={close}>
              <i className="icon icon--x" />
            </button>
          </div>
          <div className="panel__body">{children}</div>
          {footer && <div className="panel__footer">{footer}</div>}
          <p className="visually-hidden" role="status">
            <span key={attempts}>{status}</span>
          </p>
        </>
      )}
    </FinalModal>
  )
}
