import { FinalModal } from '@final-modal/react'
import { actions, looks, modalOptions } from '../../shared/options'
import preview from '../.storybook/preview'
import { AnotherModal } from './AnotherModal'
import { ModalPage } from './ModalPage'
import { StoppedPage } from './StoppedPage'

const meta = preview.meta({
  title: 'FinalModal',
  component: FinalModal,
  args: {
    ...modalOptions.args,
    keepMounted: false,
    contentClassName: 'card',
    contentTransition: 'vfm-fade',
    overlayTransition: 'vfm-fade',
  },
  argTypes: {
    ...modalOptions.argTypes,
    contentClassName: looks,
    keepMounted: { control: 'select', options: [false, true, 'visibility'], description: 'Keep the closed modal in the DOM: hidden with `display`, or with `visibility`, which also keeps its layout.' },
    ...actions('onOpenChange', 'onBeforeOpen', 'onOpened', 'onBeforeClose', 'onClosed', 'onClickOutside'),
  },
  render: (args, { name }) => <ModalPage {...args} name={name} />,
})

export const Playground = meta.story({
  render: (args, { name }) => <ModalPage {...args} name={name} buttons={<AnotherModal {...args} />} />,
})

export const BottomSheet = meta.story({
  name: 'Bottom sheet',
  args: {
    contentClassName: 'sheet',
    contentTransition: 'vfm-slide-down',
    swipeToClose: 'down',
  },
})

export const FullScreen = meta.story({
  name: 'Full screen',
  args: {
    contentClassName: 'full',
    contentTransition: 'vfm-slide-right',
    hideOverlay: true,
  },
})

export const Nested = meta.story({
  render: (args, { name }) => <ModalPage {...args} name={name} buttons={<AnotherModal {...args} last={4} />} />,
})

export const Stopped = meta.story({
  render: (args, { name }) => <StoppedPage {...args} name={name} />,
})

export const LongContent = meta.story({
  name: 'Long content',
})

export const PageInUse = meta.story({
  name: 'Page in use',
  args: {
    contentClassName: 'corner',
    hideOverlay: true,
    background: 'interactive',
    focusTrap: false,
    lockScroll: false,
  },
})
