import { useModal } from '@final-modal/react'
import { useState } from 'react'
import { ConfirmModal } from './ConfirmModal'

export default function Demo() {
  const [cancelled, setCancelled] = useState(false)

  const { open, close } = useModal({
    component: ConfirmModal,
    props: {
      title: 'Cancel your visit?',
      text: 'Friday, May 14 at 11:00, two tickets. You get your money back.',
      yes: 'Cancel visit',
      no: 'Keep visit',
      danger: true,
      onConfirm() {
        setCancelled(true)
        close()
      },
    },
  })

  return (
    <main className="stage">
      <h1>Your visit</h1>
      <p role="status">
        {cancelled ? 'It is cancelled. Your money is on its way.' : 'Friday, May 14 at 11:00, two tickets'}
      </p>
      {/** One button, so that the focus has somewhere to come back to. */}
      <button type="button" className="button" onClick={() => cancelled ? setCancelled(false) : open()}>
        {cancelled ? 'Book it again' : 'Cancel visit'}
      </button>
    </main>
  )
}
