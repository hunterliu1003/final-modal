import { defineTemplate, useModal, VueFinalModal } from '@final-modal/vue'
import DefaultSlot from './DefaultSlot.vue'

export const modal = useModal({
  component: VueFinalModal,
  slots: {
    default: defineTemplate({
      component: DefaultSlot,
      attrs: {
        text: '123',
        onClose: () => { modal.close() },
      },
    }),
  },
})
// modal.open()
