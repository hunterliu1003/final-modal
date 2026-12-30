import { FinalDialog } from '@final-modal/solid'
import { describe, dialog } from '../../shared/options'
import preview from '../.storybook/preview'
import { AnotherModal } from './AnotherModal'
import { DialogPage } from './DialogPage'

const meta = preview.meta({
  title: 'FinalDialog',
  component: FinalDialog,
  ...describe(dialog, ['onOpenChange', 'onBeforeOpen', 'onOpened', 'onBeforeClose', 'onClosed', 'onCancel', 'onClose']),
  render: (args, { name }) => <DialogPage {...args} name={name} />,
})

export const Playground = meta.story()

export const WithModal = meta.story({
  name: 'With a modal',
  render: (args, { name }) => (
    <DialogPage
      {...args}
      name={name}
      buttons={<AnotherModal contentClass="card" contentTransition="vfm-fade" overlayTransition="vfm-fade" />}
    />
  ),
})
