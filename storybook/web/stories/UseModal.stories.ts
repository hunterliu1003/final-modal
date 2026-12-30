import { html } from 'lit'
import preview from '../.storybook/preview'
import './fromCode'

/** `createModal()` and `modals` here. */
const meta = preview.meta({
  title: 'useModal',
  parameters: { controls: { disable: true }, actions: { disable: true } },
})

export const Confirm = meta.story({
  render: () => html`<confirm-page></confirm-page>`,
})

export const ById = meta.story({
  name: 'By id',
  render: () => html`<modal-by-id></modal-by-id>`,
})
