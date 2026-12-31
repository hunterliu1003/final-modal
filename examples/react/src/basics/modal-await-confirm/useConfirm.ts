import type { Question } from '../confirm-modal/ConfirmModal'
import { useModal } from '@final-modal/react'
import { useEffect, useRef } from 'react'
import { ConfirmModal } from '../confirm-modal/ConfirmModal'

export function useConfirm() {
  const { open, close } = useModal({ component: ConfirmModal })
  const settle = useRef(() => {})

  /** A question that the next one replaces, or that goes with its component, never closes: it gets its answer here. */
  useEffect(() => () => {
    settle.current()
    /** An `<Activity>` that hides the page would bring it back, and nobody waits for its answer any more. */
    void close()
  }, [close])

  return (question: Question) => new Promise<boolean>((resolve) => {
    settle.current()
    let yes = false
    settle.current = () => resolve(yes)
    open({
      ...question,
      onConfirm() {
        yes = true
        close()
      },
      onClosed: () => resolve(yes),
    })
  })
}
