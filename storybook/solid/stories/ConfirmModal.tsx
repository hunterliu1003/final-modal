import { FinalModal } from '@final-modal/solid'
import { texts } from '../../shared/texts'

export function ConfirmModal(props: { onAnswer: (answer: string) => void }) {
  return (
    <FinalModal
      class="modal"
      contentClass="card"
      contentTransition="vfm-fade"
      overlayTransition="vfm-fade"
      aria-labelledby="modal-title"
    >
      <h2 id="modal-title" class="modal__title">Are you sure?</h2>
      <p class="modal__text">{texts.Confirm}</p>
      <div class="modal__buttons">
        <button type="button" class="button button--primary" onClick={() => props.onAnswer('yes')}>Yes</button>
        <button type="button" class="button" onClick={() => props.onAnswer('no')}>No</button>
      </div>
    </FinalModal>
  )
}
