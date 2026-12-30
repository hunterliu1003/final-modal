import { useModal } from '@final-modal/solid'
import { ModalContent } from './Modals'

export const outside = useModal({
  props: {
    id: 'o',
    class: 'center',
    contentClass: 'box',
    children: ({ close }) => <ModalContent name="o" close={close} />,
  },
})
