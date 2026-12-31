import type { Question } from '../confirm-modal/ConfirmModal.svelte'
import { useModal } from '@final-modal/svelte'
import { onDestroy } from 'svelte'
import ConfirmModal from '../confirm-modal/ConfirmModal.svelte'

export function useConfirm() {
  const modal = useModal({ component: ConfirmModal })

  /** A question that the next one replaces, or that goes with its component, never closes: it gets its answer here. */
  let settle = () => {}
  onDestroy(() => settle())

  return (question: Question) => new Promise<boolean>((resolve) => {
    settle()
    let yes = false
    settle = () => resolve(yes)
    modal.open({
      ...question,
      onConfirm() {
        yes = true
        modal.close()
      },
      onClosed: settle,
    })
  })
}
