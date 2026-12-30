import type { Question } from '../confirm-modal/confirm-modal'
import { createConfirmModal } from '../confirm-modal/confirm-modal'

let settle = () => {}

export function confirm(question: Question) {
  /** The next question does not wait until the last one has left the screen. */
  settle()

  return new Promise<boolean>((resolve) => {
    let yes = false
    const { open, close } = createConfirmModal({
      ...question,
      onConfirm() {
        yes = true
        close()
      },
      onClosed: () => resolve(yes),
    })
    settle = () => {
      close()
      resolve(yes)
    }
    open()
  })
}
