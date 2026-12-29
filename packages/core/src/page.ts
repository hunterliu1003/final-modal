import type { FocusTrap } from 'focus-trap'

/** An open modal as the other modals of the page see it, whichever copy, version or framework of Final Modal opened them. */
export interface StackEntry {
  /** Its root element once it has rendered, to leave out a modal whose element was removed without unmounting it. */
  element: () => HTMLElement | undefined
  /** What takes the focus when nothing else in the modal has it. */
  content?: () => HTMLElement | undefined
  /** `none` for a modal without an overlay of its own, such as a native dialog. */
  overlay: () => 'auto' | 'persist' | 'none'
  /** Whether the keyboard cannot reach the modals below it. */
  trapsFocus: () => boolean
  /** Whether nothing below it can be used, also when it leaves the focus alone. */
  covers: () => boolean
  setIndex: (index: number) => void
  setOverlayVisible: (visible: boolean) => void
  /** A modal `<dialog>` opened or closed: it makes everything outside it inert. */
  dialogsChanged?: () => void
  /** A modal opened, started to leave or went away. */
  stackChanged?: () => void
}

/** What a modal opened from, and the root of the modal that was in. */
export interface Opener {
  element: Element
  modal: Element | null
}

export interface ModalStack {
  /** The open modals in the order they opened, until their leave transition has ended. */
  opened: StackEntry[]
  /** Those of them that are not leaving. */
  active: StackEntry[]
}

/**
 * What every modal of the page shares. A page can hold several copies of this package: two frameworks, two versions, or
 * one package that a bundler loaded twice. So it lives on globalThis and is plain data: a change to its shape that an older
 * version cannot read needs a new key.
 */
interface Page {
  stack: ModalStack
  /** The open modal `<dialog>`s in the order they opened: the last one makes everything outside it inert. */
  dialogs: HTMLDialogElement[]
  /** Given to every focus-trap, so that activating one pauses the one below, also from another copy of focus-trap. */
  traps: FocusTrap[]
  /** Traps that wait for the next frame. */
  activations: Map<StackEntry, () => void>
  /** What each modal root opened from, so the focus can go back along the modals that opened each other. */
  openers: WeakMap<Element, Opener>
  /** What the click in progress pressed. */
  press: { element: Element | null, tracked: boolean }
  /** Esc presses a modal already took. */
  handled: WeakSet<Event>
}

const KEY = Symbol.for('final-modal.page.v1')

export function createStack(): ModalStack {
  return { opened: [], active: [] }
}

export function getPage(): Page {
  const holder = globalThis as { [KEY]?: Page }
  holder[KEY] ??= {
    stack: createStack(),
    dialogs: [],
    traps: [],
    activations: new Map(),
    openers: new WeakMap(),
    press: { element: null, tracked: false },
    handled: new WeakSet(),
  }
  return holder[KEY]
}
