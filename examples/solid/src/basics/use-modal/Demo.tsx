import { useModal } from '@final-modal/solid'
import { ConfirmModal } from '../confirm-modal/ConfirmModal'

export default function Demo() {
  const { open, close } = useModal({
    component: ConfirmModal,
    props: {
      title: 'Cancel your visit?',
      text: 'Friday, May 14 at 11:00, two tickets.',
      yes: 'Cancel visit',
      no: 'Keep visit',
      onConfirm: () => close(),
    },
  })

  return (
    <main class="stage">
      <button type="button" class="button" onClick={() => open()}>Cancel visit</button>
    </main>
  )
}
