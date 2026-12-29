import preview from '../.storybook/preview'
import ConfirmPage from './ConfirmPage.vue'
import ModalById from './ModalById.vue'

const meta = preview.meta({
  title: 'useModal',
  parameters: { controls: { disable: true }, actions: { disable: true } },
})

export const Confirm = meta.story({
  render: () => ConfirmPage,
})

export const ById = meta.story({
  name: 'By id',
  render: () => ModalById,
})
