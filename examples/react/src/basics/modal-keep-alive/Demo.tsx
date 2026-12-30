import { useModal } from '@final-modal/react'
import { useEffect, useState } from 'react'
import { NoteModal } from './NoteModal'

export default function Demo() {
  const [sent, setSent] = useState(false)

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
  useEffect(() => destroy, [destroy])

  return (
    <main className="stage">
      <h1>How was your visit?</h1>
      <p role="status">{sent ? 'Thank you. We read every note.' : 'Your note goes to the people who hang the art.'}</p>
      <button type="button" className="button button--primary" onClick={() => open()}>Write a note</button>
    </main>
  )
}
