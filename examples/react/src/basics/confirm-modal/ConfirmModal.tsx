import type { ModalLifecycleProps } from '@final-modal/react'
import { FinalModal } from '@final-modal/react'
import { useId, useRef } from 'react'
import './confirm-modal.css'

export interface Question {
  title: string
  text: string
  /** What the two buttons do, in a word or two. */
  yes: string
  no: string
  danger?: boolean
}

interface ConfirmModalProps extends Question, ModalLifecycleProps {
  onConfirm: () => void
}

export function ConfirmModal({ title, text, yes, no, danger, onConfirm, ...props }: ConfirmModalProps) {
  const id = useId()
  const harmless = useRef<HTMLButtonElement>(null)

  return (
    <FinalModal
      {...props}
      className="confirm"
      overlayClassName="confirm__overlay"
      contentClassName="confirm__content"
      overlayTransition="confirm"
      contentTransition="confirm"
      focusTrap={{ initialFocus: () => harmless.current!.focus({ preventScroll: true }) }}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
    >
      {({ close }) => (
        <>
          <h2 id={`${id}-title`}>{title}</h2>
          <p id={`${id}-text`}>{text}</p>
          <div className="confirm__buttons">
            <button ref={harmless} type="button" className="button" onClick={close}>{no}</button>
            <button type="button" className={`button ${danger ? 'confirm__danger' : 'button--primary'}`} onClick={onConfirm}>{yes}</button>
          </div>
        </>
      )}
    </FinalModal>
  )
}
