import type { Args, ArgTypes, InputType } from 'storybook/internal/types'
import type { DialogOptions } from '../../packages/core/src/dialog'
import type { ModalOptions } from '../../packages/core/src/types'

interface Option extends InputType {
  description: string
  /** What a package does without it. With a `mapping`, its key. */
  initial: unknown
}

const toggle = (initial: boolean, description: string): Option => ({ initial, description, control: 'boolean' })
/** The first one is what a package does without it. */
const choice = (options: readonly unknown[], description: string): Option => ({ initial: options[0], description, control: 'select', options })

const transitions = [undefined, 'vfm-fade', 'vfm-slide-up', 'vfm-slide-right', 'vfm-slide-down', 'vfm-slide-left']

const focusTraps = {
  '{}': {},
  '{ initialFocus: \'.modal .button\' }': { initialFocus: '.modal .button' },
}

const zIndexes = {
  '({ index }) => 1000 + 2 * index': ({ index }: { index: number }) => 1000 + 2 * index,
  '() => 0': () => 0,
}

const modal = {
  contentTransition: choice(transitions, 'How the content enters and leaves.'),
  overlayTransition: choice(transitions, 'How the overlay enters and leaves.'),
  hideOverlay: toggle(false, 'Do not render an overlay.'),
  overlayBehavior: choice(['auto', 'persist'], 'Of the open modals with `auto`, only the topmost shows its overlay. One with `persist` always does.'),
  clickToClose: toggle(true, 'Close by a click outside the content.'),
  escToClose: toggle(true, 'Close by Esc.'),
  background: choice(['non-interactive', 'interactive'], 'With `interactive`, clicks go through to the page behind the modal. For its keyboard and its scroll to work as well, set `focusTrap` and `lockScroll` to `false`.'),
  focusTrap: { ...choice([...Object.keys(focusTraps), false], 'Options of focus-trap, or `false` for none.'), mapping: focusTraps },
  lockScroll: toggle(true, 'Lock the scroll of the page while the modal is open.'),
  reserveScrollBarGap: toggle(true, 'Keep the room of the scrollbar that a locked page loses.'),
  zIndexFn: { ...choice(Object.keys(zIndexes), 'The z-index of the modal at `index` of the open ones.'), mapping: zIndexes },
  swipeToClose: choice(['none', 'up', 'right', 'down', 'left'], 'Close by swiping in this direction.'),
  threshold: { initial: 0, control: { type: 'number', min: 0, step: 10 }, description: 'How many pixels a swipe has to go before the content follows it.' },
  showSwipeBanner: toggle(false, 'Swipe from the banner only.'),
  preventNavigationGestures: toggle(false, 'Keep mobile Safari from going back or forward by a swipe from the edge.'),
} satisfies Record<keyof ModalOptions | 'contentTransition' | 'overlayTransition', Option>

const dialog = {
  modal: toggle(true, 'Open with `showModal()`, or with `show()` when false.'),
  lockScroll: toggle(false, 'Lock the scroll of the page while the dialog is open.'),
  closedby: choice([undefined, 'any', 'closerequest', 'none'], 'Which actions of the user close it, an attribute of `<dialog>`.'),
} satisfies Record<keyof DialogOptions | 'closedby', Option>

function describe(options: Record<string, Option>) {
  const args: Args = {}
  const argTypes: ArgTypes = {}
  for (const [name, { initial, ...argType }] of Object.entries(options)) {
    args[name] = initial
    argTypes[name] = { ...argType, table: { type: {}, defaultValue: { summary: String(initial) } } }
  }
  return { args, argTypes }
}

/** The options that have the same name in every package. */
export const modalOptions = describe(modal)
export const dialogOptions = describe(dialog)

/** The classes that the stories have for the content. */
export const looks: InputType = { control: 'select', options: ['card', 'sheet', 'full', 'corner'], description: 'A class for the content. These are the ones of the stories.' }

/** Shows in the actions panel when one of these props is called. */
export const actions = (...names: string[]): ArgTypes => Object.fromEntries(names.map(name => [name, { action: name, table: { disable: true } }]))
