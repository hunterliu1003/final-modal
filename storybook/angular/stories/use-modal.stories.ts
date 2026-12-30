import { moduleMetadata } from '@storybook/angular-vite'
import preview from '../.storybook/preview'
import { ConfirmPage } from './confirm-page'
import { ModalById } from './modal-by-id'

/** `injectModal()` and `FinalModals` here. */
const meta = preview.meta({
  title: 'useModal',
  decorators: [moduleMetadata({ imports: [ConfirmPage, ModalById] })],
  parameters: { controls: { disable: true }, actions: { disable: true } },
})

export const Confirm = meta.story({
  render: () => ({ template: '<confirm-page />' }),
})

export const ById = meta.story({
  name: 'By id',
  render: () => ({ template: '<modal-by-id />' }),
})
