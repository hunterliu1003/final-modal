import { useModal } from '@final-modal/solid'
import { createSignal } from 'solid-js'
import { ConfirmModal } from './ConfirmModal'

export default function Demo() {
  const [cancelled, setCancelled] = createSignal(false)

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
    <main class="stage">
      <h1>Your visit</h1>
      <p role="status">
        {cancelled() ? 'It is cancelled. Your money is on its way.' : 'Friday, May 14 at 11:00, two tickets'}
      </p>
      {/** One button, so that the focus has somewhere to come back to. */}
      <button type="button" class="button" onClick={() => cancelled() ? setCancelled(false) : open()}>
        {cancelled() ? 'Book it again' : 'Cancel visit'}
      </button>
    </main>
  )
}
