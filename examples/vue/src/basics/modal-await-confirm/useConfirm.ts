import type { Question } from '../confirm-modal/ConfirmModal.vue'
import { useModal } from '@final-modal/vue'
import { onBeforeUnmount, shallowRef } from 'vue'
import ConfirmModal from '../confirm-modal/ConfirmModal.vue'

export function useConfirm() {
  const attrs = shallowRef({} as Question & { onConfirm: () => void, onClosed?: () => void })
  const { open, close } = useModal({ component: ConfirmModal, attrs })

  /** A question that the next one replaces, or that goes with its component, never closes: it gets its answer here. */
  const settle = () => attrs.value.onClosed?.()
  onBeforeUnmount(settle)

  return (question: Question) => new Promise<boolean>((resolve) => {
    settle()
    let yes = false
    attrs.value = {
      ...question,
      onConfirm() {
        yes = true
        close()
      },
      onClosed: () => resolve(yes),
    }
    open()
  })
}
