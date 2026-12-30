import type { Args } from '@storybook/angular-vite'
import { FinalDialog, FinalModalContent } from '@final-modal/angular'
import { argsToTemplate, moduleMetadata } from '@storybook/angular-vite'
import { describe, dialog } from '../../shared/options'
import { texts } from '../../shared/texts'
import preview from '../.storybook/preview'
import { AnotherModal } from './another-modal'
import { PageBehind } from './page-behind'

function page(args: Args, name: string, buttons = '') {
  return {
    props: { ...args, name, text: texts[name] },
    template: `
      <page-behind (open)="dialog.open()" />
      <final-dialog #dialog [open]="true" ${argsToTemplate(args)} class="card" aria-labelledby="dialog-title">
        <ng-container *finalModalContent="let close">
          <h2 id="dialog-title" class="modal__title">{{ name }}</h2>
          <p class="modal__text">{{ text }}</p>
          <div class="modal__buttons">
            ${buttons}
            <button type="button" class="button" (click)="close()">Close</button>
          </div>
        </ng-container>
      </final-dialog>
    `,
  }
}

const meta = preview.meta({
  title: 'FinalDialog',
  component: FinalDialog,
  decorators: [moduleMetadata({ imports: [AnotherModal, FinalDialog, FinalModalContent, PageBehind] })],
  ...describe(dialog, ['openChange', 'beforeOpen', 'opened', 'beforeClose', 'closed', 'dialogCancel', 'dialogClose']),
  render: (args, { name }) => page(args, name),
})

export const Playground = meta.story()

export const WithModal = meta.story({
  name: 'With a modal',
  render: (args, { name }) => page(args, name, `<another-modal [options]="{ contentClass: 'card', contentTransition: 'vfm-fade', overlayTransition: 'vfm-fade' }" />`),
})
