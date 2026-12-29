import type { Question } from '../confirm-modal/ConfirmModal.vue'
import { useModal } from '@final-modal/vue'
import { shallowRef } from 'vue'
import ConfirmModal from '../confirm-modal/ConfirmModal.vue'

export function useConfirm() {
  const attrs = shallowRef({} as Question & { onConfirm: () => void, onClosed: () => void })
  const { open, close } = useModal({ component: ConfirmModal, attrs })

  return (question: Question) => new Promise<boolean>((resolve) => {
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
