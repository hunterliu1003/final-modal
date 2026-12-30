import { useModals } from '@final-modal/react'
import { ConfirmModal } from '../confirm-modal/ConfirmModal'
import { CancelButton } from './CancelButton'

export default function Demo() {
  const { close } = useModals()

  return (
    <>
      <main className="stage">
        <CancelButton />
      </main>

      <ConfirmModal
        modalId="cancel-visit"
        title="Cancel your visit?"
        text="Friday, May 14 at 11:00, two tickets."
        yes="Cancel visit"
        no="Keep visit"
        onConfirm={() => close('cancel-visit')}
      />
    </>
  )
}
