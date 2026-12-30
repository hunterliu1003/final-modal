import { useModal } from '@final-modal/svelte'
import HandleModal from './HandleModal.svelte'

export const outside = useModal({
  component: HandleModal,
  props: { name: 'o', id: 'o', class: 'center', contentClass: 'box' },
})
