import { FinalModal, useModals } from '@final-modal/solid'
import { onSettled } from 'solid-js'
import { texts } from '../../shared/texts'
import { PageBehind } from './PageBehind'

export function ModalById() {
  const { open } = useModals()

  onSettled(() => void open('greeting'))

  return (
    <>
      <PageBehind onOpen={() => open('greeting')} />
      <FinalModal
        modalId="greeting"
        class="modal"
        contentClass="card"
        contentTransition="vfm-fade"
        overlayTransition="vfm-fade"
        aria-labelledby="modal-title"
      >
        {({ close }) => (
          <>
            <h2 id="modal-title" class="modal__title">By id</h2>
            <p class="modal__text">{texts['By id']}</p>
            <div class="modal__buttons">
              <button type="button" class="button" onClick={() => close()}>Close</button>
            </div>
          </>
        )}
      </FinalModal>
    </>
  )
}
