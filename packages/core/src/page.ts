/** An open modal as the other modals of the page see it, whichever copy, version or framework of Final Modal opened them. */
export interface StackEntry {
  /** Its root element once it has rendered, to leave out a modal whose element was removed without unmounting it. */
  element: () => HTMLElement | undefined
  /** What takes the focus when nothing else in the modal has it. */
  content?: () => HTMLElement | undefined
  /** What it opened from. */
  opener?: Opener | undefined
  /** `none` for a modal without an overlay of its own, such as a native dialog. */
  overlay: () => 'auto' | 'persist' | 'none'
  /** Whether the keyboard cannot reach the modals below it. */
  trapsFocus: () => boolean
  /** Whether nothing below it can be used, also when it leaves the focus alone. */
  covers: () => boolean
  /** Whether it has just opened, and what opened it still has the focus. */
  awaitsFocus?: () => boolean
  setIndex: (index: number) => void
  setOverlayVisible: (visible: boolean) => void
  /** A modal `<dialog>` opened or closed: it makes everything outside it inert. */
  dialogsChanged?: () => void
  /** A modal opened, started to leave or went away. */
  stackChanged?: () => void
  /** One below it entered the top layer, and is above everything that was in there. */
  reenter?: () => void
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
  /** What each modal root opened from, so the focus can go back along the modals that opened each other. */
  openers: WeakMap<Element, Opener>
  /** What the click in progress pressed, and whether it is one to ignore. */
  press: { element: Element | null, stray: boolean, tracked: boolean }
  /** What was pressed or had the focus last, and what did before one went into each popup, such as a menu. */
  trail: { last?: Element | undefined, origins: WeakMap<Element, Element> }
  /** What gets the focus back in a moment. */
  returning?: Opener | undefined
  /** Esc presses a modal already took. */
  handled: WeakSet<Event>
}

const KEY = Symbol.for('final-modal.page.v1')

export function createStack(): ModalStack {
  return { opened: [], active: [] }
}

export function getPage(): Page {
  const holder = globalThis as { [KEY]?: Partial<Page> }
  /** Each on its own: a version that knows less of them can have been here first. */
  const page = holder[KEY] ??= {}
  page.stack ??= createStack()
  page.dialogs ??= []
  page.openers ??= new WeakMap()
  page.press ??= { element: null, stray: false, tracked: false }
  page.trail ??= { origins: new WeakMap() }
  page.handled ??= new WeakSet()
  return page as Page
}
