import preview from '../.storybook/preview'
import ConfirmPage from './ConfirmPage.svelte'
import ModalById from './ModalById.svelte'
import { show } from './show'

const meta = preview.meta({
  title: 'useModal',
  parameters: { controls: { disable: true }, actions: { disable: true } },
})

export const Confirm = meta.story({
  render: () => show(ConfirmPage, {}),
})

export const ById = meta.story({
  name: 'By id',
  render: () => show(ModalById, {}),
})
