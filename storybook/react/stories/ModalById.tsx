import { FinalModal, useModals } from '@final-modal/react'
import { useEffect } from 'react'
import { texts } from '../../shared/texts'
import { PageBehind } from './PageBehind'

export function ModalById() {
  const { open } = useModals()

  useEffect(() => void open('greeting'), [open])

  return (
    <>
      <PageBehind onOpen={() => open('greeting')} />
      <FinalModal
        modalId="greeting"
        className="modal"
        contentClassName="card"
        contentTransition="vfm-fade"
        overlayTransition="vfm-fade"
        aria-labelledby="modal-title"
      >
        {({ close }) => (
          <>
            <h2 id="modal-title" className="modal__title">By id</h2>
            <p className="modal__text">{texts['By id']}</p>
            <div className="modal__buttons">
              <button type="button" className="button" onClick={close}>Close</button>
            </div>
          </>
        )}
      </FinalModal>
    </>
  )
}
