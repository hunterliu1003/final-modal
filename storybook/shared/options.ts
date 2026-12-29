import type { Args, ArgTypes, InputType } from 'storybook/internal/types'
import type { DialogOptions } from '../../packages/core/src/dialog'
import type { ModalOptions } from '../../packages/core/src/types'
import { fn } from 'storybook/test'

interface Option extends InputType {
  description: string
  /** What a package does without it. */
  initial: unknown
  /** How it is written, when `initial` is only its name. */
  summary?: string
}

const toggle = (initial: boolean, description: string): Option => ({ initial, description, control: 'boolean' })
/** The first one is what a package does without it. */
export const choice = (options: readonly unknown[], description: string): Option => ({ initial: options[0], description, control: 'select', options })

const transitions = [undefined, 'vfm-fade', 'vfm-slide-up', 'vfm-slide-right', 'vfm-slide-down', 'vfm-slide-left']

export const modal = {
  contentTransition: choice(transitions, 'How the content enters and leaves.'),
  overlayTransition: choice(transitions, 'How the overlay enters and leaves.'),
  hideOverlay: toggle(false, 'Do not render an overlay.'),
  overlayBehavior: choice(['auto', 'persist'], 'Of the open modals with `auto`, only the topmost shows its overlay. One with `persist` always does.'),
  clickToClose: toggle(true, 'Close by a click outside the content.'),
  escToClose: toggle(true, 'Close by Esc.'),
  background: choice(['non-interactive', 'interactive'], 'With `interactive`, clicks go through to the page behind the modal. For its keyboard and its scroll to work as well, set `focusTrap` and `lockScroll` to `false`.'),
  /** The address of a story cannot hold an object or a function, but its name. */
  focusTrap: {
    ...choice(['default', 'first-button', false], 'Options of focus-trap, or `false` for none.'),
    summary: '{}',
    mapping: { 'default': {}, 'first-button': { initialFocus: '.modal .button' } },
    control: { type: 'select', labels: { 'default': '{}', 'first-button': '{ initialFocus: \'.modal .button\' }' } },
  },
  lockScroll: toggle(true, 'Lock the scroll of the page while the modal is open.'),
  reserveScrollBarGap: toggle(true, 'Keep the room of the scrollbar that a locked page loses.'),
  zIndexFn: {
    ...choice(['default', 'zero'], 'The z-index of the modal at `index` of the open ones.'),
    summary: '({ index }) => 1000 + 2 * index',
    mapping: { default: ({ index }: { index: number }) => 1000 + 2 * index, zero: () => 0 },
    control: { type: 'select', labels: { default: '({ index }) => 1000 + 2 * index', zero: '() => 0' } },
  },
  swipeToClose: choice(['none', 'up', 'right', 'down', 'left'], 'Close by swiping in this direction.'),
  threshold: { initial: 0, control: { type: 'number', min: 0, step: 10 }, description: 'How many pixels a swipe has to go before the content follows it.' },
  showSwipeBanner: toggle(false, 'Swipe from the banner only.'),
  preventNavigationGestures: toggle(false, 'Keep mobile Safari from going back or forward by a swipe from the edge.'),
} satisfies Record<keyof ModalOptions | 'contentTransition' | 'overlayTransition', Option>

/** Vue has `displayDirective` for it. */
export const keepMounted = choice([false, true, 'visibility'], 'Keep the closed modal in the DOM: hidden with `display`, or with `visibility`, which also keeps its layout.')

export const dialog = {
  modal: toggle(true, 'Open with `showModal()`, or with `show()` when false.'),
  lockScroll: toggle(false, 'Lock the scroll of the page while the dialog is open.'),
  closedby: choice([undefined, 'any', 'closerequest', 'none'], 'Which actions of the user close it, an attribute of `<dialog>`.'),
} satisfies Record<keyof DialogOptions | 'closedby', Option>

/** The controls of a component, and its events, which show in the actions panel. */
export function describe(options: Record<string, Option>, events: string[]) {
  const args: Args = {}
  const argTypes: ArgTypes = {}
  for (const [name, { initial, summary = String(initial), ...argType }] of Object.entries(options)) {
    args[name] = initial
    argTypes[name] = { ...argType, table: { type: {}, defaultValue: { summary } } }
  }
  for (const name of events) {
    args[name] = fn()
    argTypes[name] = { table: { disable: true } }
  }
  return { args, argTypes }
}

/** The classes that the stories have for the content. */
export const looks: InputType = { control: 'select', options: ['card', 'sheet', 'full', 'corner'], description: 'A class for the content. These are the ones of the stories.' }
