import { useModal } from '@final-modal/vue'
import HandleModal from './HandleModal.vue'

export const outside = useModal({
  component: HandleModal,
  attrs: { id: 'o', name: 'o', class: 'center', contentClass: 'box' },
})
