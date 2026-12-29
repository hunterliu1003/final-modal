import { FinalModal } from '@final-modal/svelte'
import { describe, keepMounted, looks, modal } from '../../shared/options'
import preview from '../.storybook/preview'
import InPlacePage from './InPlacePage.svelte'
import ModalPage from './ModalPage.svelte'
import { show } from './show'
import StoppedPage from './StoppedPage.svelte'

const { args, argTypes } = describe({ ...modal, keepMounted }, ['onOpenChange', 'onBeforeOpen', 'onOpened', 'onBeforeClose', 'onClosed', 'onClickOutside'])

const meta = preview.meta({
  title: 'FinalModal',
  component: FinalModal,
  args: {
    ...args,
    contentClass: 'card',
    contentTransition: 'vfm-fade',
    overlayTransition: 'vfm-fade',
  },
  argTypes: { ...argTypes, contentClass: looks },
  render: (args, { name }) => show(ModalPage, { ...args, name }),
})

export const Playground = meta.story({
  render: (args, { name }) => show(ModalPage, { ...args, name, last: 2 }),
})

export const BottomSheet = meta.story({
  name: 'Bottom sheet',
  args: {
    contentClass: 'sheet',
    contentTransition: 'vfm-slide-down',
    swipeToClose: 'down',
  },
})

export const FullScreen = meta.story({
  name: 'Full screen',
  args: {
    contentClass: 'full',
    contentTransition: 'vfm-slide-right',
    hideOverlay: true,
  },
})

export const Nested = meta.story({
  render: (args, { name }) => show(ModalPage, { ...args, name, last: 4 }),
})

export const Stopped = meta.story({
  render: (args, { name }) => show(StoppedPage, { ...args, name }),
})

export const LongContent = meta.story({
  name: 'Long content',
})

export const PageInUse = meta.story({
  name: 'Page in use',
  args: {
    contentClass: 'corner',
    hideOverlay: true,
    background: 'interactive',
    focusTrap: false,
    lockScroll: false,
  },
})

export const InPlace = meta.story({
  name: 'In place',
  args: {
    appendTo: false,
    style: 'position: absolute',
  },
  render: (args, { name }) => show(InPlacePage, { ...args, name }),
})
