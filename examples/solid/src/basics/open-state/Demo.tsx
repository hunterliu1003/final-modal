import { createSignal } from 'solid-js'
import { ConfirmModal } from '../confirm-modal/ConfirmModal'

export default function Demo() {
  const [open, setOpen] = createSignal(false)

  return (
    <>
      <main class="stage">
        <button type="button" class="button" onClick={() => setOpen(true)}>Cancel visit</button>
      </main>

      <ConfirmModal
        open={open()}
        onOpenChange={setOpen}
        title="Cancel your visit?"
        text="Friday, May 14 at 11:00, two tickets."
        yes="Cancel visit"
        no="Keep visit"
        onConfirm={() => setOpen(false)}
      />
    </>
  )
}
