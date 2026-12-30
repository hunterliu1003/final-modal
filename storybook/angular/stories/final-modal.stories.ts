import type { Args } from '@storybook/angular-vite'
import { FinalModal, FinalModalContent } from '@final-modal/angular'
import { argsToTemplate, moduleMetadata } from '@storybook/angular-vite'
import { describe, keepMounted, looks, modal } from '../../shared/options'
import { texts } from '../../shared/texts'
import preview from '../.storybook/preview'
import { AnotherModal } from './another-modal'
import { PageBehind } from './page-behind'
import { Refusing } from './refusing'

const { args, argTypes } = describe({ ...modal, keepMounted }, ['openChange', 'beforeOpen', 'opened', 'beforeClose', 'closed', 'clickOutside'])

interface Page {
  attributes?: string
  buttons?: string
  status?: string
}

function page(args: Args, name: string, { attributes = '', buttons = '', status = '' }: Page = {}) {
  return {
    props: { ...args, args, name, text: texts[name] },
    /** `argsToTemplate()` takes every function for the listener of an output. */
    template: `
      <page-behind (open)="modal.open()">${status}</page-behind>
      <final-modal
        #modal
        [open]="true"
        ${argsToTemplate(args, { exclude: ['zIndexFn'] })}
        [zIndexFn]="zIndexFn"
        ${attributes}
        class="modal"
        aria-labelledby="modal-title"
      >
        <ng-container *finalModalContent="let close">
          <h2 id="modal-title" class="modal__title">{{ name }}</h2>
          <p class="modal__text">${status || '{{ text }}'}</p>
          <label class="modal__field">Note <input></label>
          <div class="modal__buttons">
            ${buttons}
            <button type="button" class="button" (click)="close()">Close</button>
          </div>
        </ng-container>
      </final-modal>
    `,
  }
}

const meta = preview.meta({
  title: 'FinalModal',
  component: FinalModal,
  decorators: [moduleMetadata({ imports: [AnotherModal, FinalModal, FinalModalContent, PageBehind, Refusing] })],
  args: {
    ...args,
    contentClass: 'card',
    contentTransition: 'vfm-fade',
    overlayTransition: 'vfm-fade',
  },
  argTypes: { ...argTypes, contentClass: looks },
  render: (args, { name }) => page(args, name),
})

export const Playground = meta.story({
  render: (args, { name }) => page(args, name, { buttons: '<another-modal [options]="args" />' }),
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
  render: (args, { name }) => page(args, name, { buttons: '<another-modal [options]="args" [last]="4" />' }),
})

export const Stopped = meta.story({
  render: (args, { name }) => page(args, name, { attributes: 'refusing #refusing="refusing"', status: '{{ refusing.status() }}' }),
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
    style: { position: 'absolute' },
  },
  render: (args, { name }) => {
    const { props, template } = page(args, name)
    return { props, template: `<div class="box">${template}</div>` }
  },
})
