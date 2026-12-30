```tsx [In your JSX]
import { FinalModal } from '@final-modal/solid'
import { createSignal } from 'solid-js'

export function OpeningHours() {
  const [open, setOpen] = createSignal(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>Opening hours</button>
      <FinalModal
        open={open()}
        onOpenChange={setOpen}
        class="center"
        contentClass="card"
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
import { useModal } from '@final-modal/solid'
import { ConfirmModal } from './ConfirmModal'

export function CancelVisit(props: { visit: string }) {
  const { open, close } = useModal({
    component: ConfirmModal,
    props: {
      title: 'Cancel your visit?',
      text: 'You get your money back.',
      yes: 'Cancel visit',
      no: 'Keep visit',
      async onConfirm() {
        await fetch(`/visits/${props.visit}`, { method: 'DELETE' })
        close()
      },
    },
  })
  return <button onClick={() => open()}>Cancel visit</button>
}
```
