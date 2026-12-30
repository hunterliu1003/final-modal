import { useModal } from '@final-modal/solid'
import { createSignal, onSettled } from 'solid-js'
import { NoteModal } from './NoteModal'

export default function Demo() {
  const [sent, setSent] = createSignal(false)

  const { open, close, destroy } = useModal({
    component: NoteModal,
    keepMounted: true,
    props: {
      async onSend() {
        setSent(true)
        /** Opened again before it was gone, it stays. */
        if (await close() === 'closed')
          destroy()
      },
    },
  })

  /** Kept mounted, the modal does not go away with this component. */
  onSettled(() => destroy)

  return (
    <main class="stage">
      <h1>How was your visit?</h1>
      <p role="status">{sent() ? 'Thank you. We read every note.' : 'Your note goes to the people who hang the art.'}</p>
      <button type="button" class="button button--primary" onClick={() => open()}>Write a note</button>
    </main>
  )
}
