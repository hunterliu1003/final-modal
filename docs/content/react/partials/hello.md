```tsx [In your markup]
import { FinalModal } from '@final-modal/react'
import { useState } from 'react'

export function OpeningHours() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>Opening hours</button>
      <FinalModal
        open={open}
        onOpenChange={setOpen}
        className="center"
        contentClassName="card"
        contentTransition="vfm-fade"
        overlayTransition="vfm-fade"
        aria-labelledby="hours"
      >
        <h2 id="hours">Opening hours</h2>
        <p>Daily from 10 to 6, on Fridays until 9.</p>
      </FinalModal>
    </>
  )
}
```

```tsx [From code]
import { useModal } from '@final-modal/react'
import { ConfirmModal } from './ConfirmModal'

export function CancelVisit({ visit }: { visit: string }) {
  const { open, close } = useModal({
    component: ConfirmModal,
    props: {
      title: 'Cancel your visit?',
      text: 'You get your money back.',
      yes: 'Cancel visit',
      no: 'Keep visit',
      async onConfirm() {
        await fetch(`/visits/${visit}`, { method: 'DELETE' })
        close()
      },
    },
  })

  return <button onClick={() => open()}>Cancel visit</button>
}
```
