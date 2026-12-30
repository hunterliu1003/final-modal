import type { Question } from '../confirm-modal/ConfirmModal'
import { useModal } from '@final-modal/solid'
import { onCleanup } from 'solid-js'
import { ConfirmModal } from '../confirm-modal/ConfirmModal'

export function useConfirm() {
  const { open, close } = useModal({ component: ConfirmModal })

  /** A question that the next one replaces, or that goes with its component, never closes: it gets its answer here. */
  let settle = () => {}
  onCleanup(() => settle())

  return (question: Question) => new Promise<boolean>((resolve) => {
    settle()
    let yes = false
    settle = () => resolve(yes)
    open({
      ...question,
      onConfirm() {
        yes = true
        close()
      },
      onClosed: settle,
    })
  })
}
