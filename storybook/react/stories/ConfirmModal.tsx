import { FinalModal } from '@final-modal/react'
import { texts } from '../../shared/texts'

export function ConfirmModal({ onAnswer }: { onAnswer: (answer: string) => void }) {
  return (
    <FinalModal
      className="modal"
      contentClassName="card"
      contentTransition="vfm-fade"
      overlayTransition="vfm-fade"
      aria-labelledby="modal-title"
    >
      <h2 id="modal-title" className="modal__title">Are you sure?</h2>
      <p className="modal__text">{texts.Confirm}</p>
      <div className="modal__buttons">
        <button type="button" className="button button--primary" onClick={() => onAnswer('yes')}>Yes</button>
        <button type="button" className="button" onClick={() => onAnswer('no')}>No</button>
      </div>
    </FinalModal>
  )
}
