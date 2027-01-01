import type { Platform, Site } from '../../sites'
import { SITES } from '../../sites'

/** Empty once the first stable versions are out. */
const TAG = '@beta'

const NAMES_IN_MOST = {
  modal: '<FinalModal>',
  dialog: '<FinalDialog>',
  container: '<ModalsContainer>',
  useModal: 'useModal()',
  open: 'open()',
  class: 'class',
  contentClass: 'contentClass',
  overlayClass: 'overlayClass',
  beforeOpen: 'onBeforeOpen',
  beforeClose: 'onBeforeClose',
  opened: 'onOpened',
  closed: 'onClosed',
  keepMounted: 'keepMounted',
  keepAlive: 'keepMounted',
  appendTo: 'appendTo',
  overlaySelector: '.overlay',
  modalPage: '/api/components/final-modal',
  dialogPage: '/api/components/final-dialog',
  useModalPage: '/api/functions/use-modal',
  modals: 'useModals()',
  modalsPage: '/api/functions/use-modals',
  lifecyclePage: '/api/functions/use-modal-lifecycle',
}

const EVENTS = { beforeOpen: 'beforeOpen', beforeClose: 'beforeClose', opened: 'opened', closed: 'closed' }

const NAMES_IN: Record<Platform, Partial<typeof NAMES_IN_MOST>> = {
  vue: {
    ...EVENTS,
    modal: '<VueFinalModal>',
    dialog: '<VueFinalDialog>',
    keepMounted: 'displayDirective',
    keepAlive: 'keepAlive',
    appendTo: 'teleportTo',
    modalPage: '/api/components/vue-final-modal',
    dialogPage: '/api/components/vue-final-dialog',
    useModalPage: '/api/composables/use-modal',
    modals: 'useVfm()',
    modalsPage: '/api/composables/use-vfm',
    lifecyclePage: '/api/composables/use-modal-lifecycle',
  },
  react: {
    class: 'className',
    contentClass: 'contentClassName',
    overlayClass: 'overlayClassName',
    useModalPage: '/api/hooks/use-modal',
    modalsPage: '/api/hooks/use-modals',
    lifecyclePage: '/api/hooks/use-modal-lifecycle',
  },
  svelte: {},
  solid: {},
  angular: {
    ...EVENTS,
    modal: '<final-modal>',
    dialog: '<final-dialog>',
    useModal: 'injectModal()',
    useModalPage: '/api/functions/inject-modal',
    modals: 'FinalModals',
    modalsPage: '/api/functions/final-modals',
    lifecyclePage: '/api/functions/inject-modal-lifecycle',
  },
  web: {
    ...EVENTS,
    beforeOpen: 'beforeopen',
    beforeClose: 'beforeclose',
    modal: '<final-modal>',
    dialog: '<final-dialog>',
    useModal: 'createModal()',
    open: 'show()',
    overlaySelector: 'final-modal::part(overlay)',
    modalPage: '/api/elements/final-modal',
    dialogPage: '/api/elements/final-dialog',
    useModalPage: '/api/functions/create-modal',
    modals: 'modals',
    modalsPage: '/api/functions/modals',
    lifecyclePage: '/api/functions/create-modal-lifecycle',
  },
}

const PAGES = ['modalPage', 'dialogPage', 'useModalPage', 'modalsPage', 'lifecyclePage'] as const

/** The path that a page has on the site of another framework, if it is there. */
export function pathIn(platform: Platform, path: string, current: Site) {
  const key = current !== 'hub' && PAGES.find(key => namesOf(current)[key] === path)
  return key ? namesOf(platform)[key]! : path
}

/** What the shared pages write as `$[modal]`, in the words of each framework. */
export function namesOf(platform: Platform): Record<string, string> {
  const { framework } = SITES[platform]
  return {
    ...NAMES_IN_MOST,
    ...NAMES_IN[platform],
    framework: platform === 'web' ? 'the web' : framework,
    developers: platform === 'web' ? 'web developers' : `${framework} developers`,
    package: `@final-modal/${platform}`,
    install: `@final-modal/${platform}${TAG}`,
    cdn: `@final-modal/${platform}${TAG || (platform === 'vue' ? '@5' : '@1')}`,
    beta: TAG && 'It is in beta: please [tell us](https://github.com/hunterliu1003/final-modal/issues) what does not work.',
  }
}
