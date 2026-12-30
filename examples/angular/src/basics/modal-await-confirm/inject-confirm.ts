import type { Question } from '../confirm-modal/confirm-modal'
import { DestroyRef, inject } from '@angular/core'
import { injectModal } from '@final-modal/angular'
import { ConfirmModal } from '../confirm-modal/confirm-modal'

export function injectConfirm() {
  let yes = false
  let answer: ((yes: boolean) => void) | undefined

  const modal = injectModal({
    component: ConfirmModal,
    outputs: {
      confirm: () => {
        yes = true
        modal.close()
      },
      closed: settle,
    },
  })

  /** A question that the next one replaces, or that goes with its component, never closes: it gets its answer here. */
  inject(DestroyRef).onDestroy(settle)

  function settle() {
    answer?.(yes)
    yes = false
  }

  return (question: Question) => new Promise<boolean>((resolve) => {
    settle()
    answer = resolve
    modal.open(question)
  })
}
