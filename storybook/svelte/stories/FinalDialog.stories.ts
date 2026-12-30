import { FinalDialog } from '@final-modal/svelte'
import { describe, dialog } from '../../shared/options'
import preview from '../.storybook/preview'
import DialogPage from './DialogPage.svelte'
import { show } from './show'

const { args, argTypes } = describe(dialog, ['onOpenChange', 'onBeforeOpen', 'onOpened', 'onBeforeClose', 'onClosed', 'oncancel', 'onclose'])

const meta = preview.meta({
  title: 'FinalDialog',
  component: FinalDialog,
  args: { ...args },
  argTypes,
  render: (args, { name }) => show(DialogPage, { ...args, name }),
})

export const Playground = meta.story()

export const WithModal = meta.story({
  name: 'With a modal',
  render: (args, { name }) => show(DialogPage, { ...args, name, withModal: true }),
})
