import { html } from 'lit'
import { describe, looks, modal } from '../../shared/options'
import preview from '../.storybook/preview'
import { modalPage } from './modalPage'

const { args, argTypes } = describe(modal, ['openchange', 'beforeopen', 'opened', 'beforeclose', 'closed', 'clickoutside'])

const meta = preview.meta({
  title: 'FinalModal',
  args: {
    ...args,
    look: 'card',
    contentTransition: 'vfm-fade',
    overlayTransition: 'vfm-fade',
  },
  argTypes: { ...argTypes, look: looks },
  render: (args, { name }) => modalPage(args, name),
})

export const Playground = meta.story({
  render: (args, { name }) => modalPage(args, name, { last: 2 }),
})

export const BottomSheet = meta.story({
  name: 'Bottom sheet',
  args: {
    look: 'sheet',
    contentTransition: 'vfm-slide-down',
    swipeToClose: 'down',
  },
})

export const FullScreen = meta.story({
  name: 'Full screen',
  args: {
    look: 'full',
    contentTransition: 'vfm-slide-right',
    hideOverlay: true,
  },
})

export const Nested = meta.story({
  render: (args, { name }) => modalPage(args, name, { last: 4 }),
})

export const Stopped = meta.story({
  render: args => html`<stopped-page .args=${args}></stopped-page>`,
})

export const LongContent = meta.story({
  name: 'Long content',
})

export const PageInUse = meta.story({
  name: 'Page in use',
  args: {
    look: 'corner',
    hideOverlay: true,
    background: 'interactive',
    focusTrap: false,
    lockScroll: false,
  },
})

export const InPlace = meta.story({
  name: 'In place',
  render: (args, { name }) => html`<div class="box">${modalPage(args, name, { style: 'position: absolute' })}</div>`,
})
