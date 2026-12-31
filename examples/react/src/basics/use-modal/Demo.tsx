import { useModal } from '@final-modal/react'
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
    <main className="stage">
      <button type="button" className="button" onClick={() => open()}>Cancel visit</button>
    </main>
  )
}
