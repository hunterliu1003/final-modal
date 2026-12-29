import { describe, dialog } from '../../shared/options'
import preview from '../.storybook/preview'
import { dialogPage } from './dialogPage'
import { anotherModal } from './modal'

const meta = preview.meta({
  title: 'FinalDialog',
  ...describe(dialog, ['openchange', 'beforeopen', 'opened', 'beforeclose', 'closed', 'cancel', 'close']),
  render: (args, { name }) => dialogPage(args, name),
})

export const Playground = meta.story()

export const WithModal = meta.story({
  name: 'With a modal',
  render: (args, { name }) => dialogPage(args, name, anotherModal({ look: 'card', contentTransition: 'vfm-fade', overlayTransition: 'vfm-fade' })),
})
