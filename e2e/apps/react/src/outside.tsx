import { createModal } from '@final-modal/react'
import { ModalContent } from './Modals'

export const outside = createModal({
  props: {
    id: 'o',
    className: 'center',
    contentClassName: 'box',
    children: ({ close }) => <ModalContent name="o" close={close} />,
  },
})
