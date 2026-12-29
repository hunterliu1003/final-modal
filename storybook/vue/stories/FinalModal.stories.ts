import { VueFinalModal } from '@final-modal/vue'
import { h } from 'vue'
import { choice, describe, looks, modal } from '../../shared/options'
import preview from '../.storybook/preview'
import AnotherModal from './AnotherModal.vue'
import ModalPage from './ModalPage.vue'
import StoppedPage from './StoppedPage.vue'

const { args, argTypes } = describe(
  { ...modal, displayDirective: choice(['if', 'show', 'visible'], 'How the closed modal is hidden.') },
  ['onUpdate:modelValue', 'onBeforeOpen', 'onOpened', 'onBeforeClose', 'onClosed', 'onClickOutside'],
)

const meta = preview.meta({
  title: 'FinalModal',
  component: VueFinalModal,
  args: {
    ...args,
    contentClass: 'card',
    contentTransition: 'vfm-fade',
    overlayTransition: 'vfm-fade',
  },
  argTypes: { ...argTypes, contentClass: looks },
  render: (args, { name }) => () => h(ModalPage, { ...args, name }),
})

export const Playground = meta.story({
  render: (args, { name }) => () => h(ModalPage, { ...args, name }, () => h(AnotherModal, args)),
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
  render: (args, { name }) => () => h(ModalPage, { ...args, name }, () => h(AnotherModal, { ...args, last: 4 })),
})

export const Stopped = meta.story({
  render: args => () => h(StoppedPage, args),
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
    teleportTo: false,
    style: { position: 'absolute' },
  },
  render: (args, { name }) => () => h('div', { class: 'box' }, h(ModalPage, { ...args, name })),
})
