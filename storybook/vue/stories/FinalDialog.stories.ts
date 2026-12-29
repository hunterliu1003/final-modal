import { VueFinalDialog } from '@final-modal/vue'
import { h } from 'vue'
import { actions, dialogOptions } from '../../shared/options'
import preview from '../.storybook/preview'
import AnotherModal from './AnotherModal.vue'
import DialogPage from './DialogPage.vue'

const meta = preview.meta({
  title: 'FinalDialog',
  component: VueFinalDialog,
  args: dialogOptions.args,
  argTypes: {
    ...dialogOptions.argTypes,
    ...actions('onUpdate:modelValue', 'onBeforeOpen', 'onOpened', 'onBeforeClose', 'onClosed', 'onCancel', 'onClose'),
  },
  render: (args, { name }) => () => h(DialogPage, { ...args, name }),
})

export const Playground = meta.story()

export const WithModal = meta.story({
  name: 'With a modal',
  render: (args, { name }) => () => h(DialogPage, { ...args, name }, () =>
    h(AnotherModal, { contentClass: 'card', contentTransition: 'vfm-fade', overlayTransition: 'vfm-fade' })),
})
