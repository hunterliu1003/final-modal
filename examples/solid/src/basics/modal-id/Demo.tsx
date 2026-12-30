import { useModals } from '@final-modal/solid'
import { ConfirmModal } from '../confirm-modal/ConfirmModal'
import { CancelButton } from './CancelButton'

export default function Demo() {
  const modals = useModals()

  return (
    <>
      <main class="stage">
        <CancelButton />
      </main>

      <ConfirmModal
        modalId="cancel-visit"
        title="Cancel your visit?"
        text="Friday, May 14 at 11:00, two tickets."
        yes="Cancel visit"
        no="Keep visit"
        onConfirm={() => modals.close('cancel-visit')}
      />
    </>
  )
}
