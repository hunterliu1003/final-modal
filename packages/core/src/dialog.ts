import type { LifecycleConfig, LifecycleState } from './lifecycle'
import type { ModalRegistry } from './modal'
import type { StackEntry } from './page'
import type { ModalToggle } from './types'
import type { AfterRender } from './utils'
import { createHookTransitions, createLifecycle } from './lifecycle'
import { getPage } from './page'
import { createScrollHold } from './scroll'
import { leaveStack, pushToStack, removeFromStack } from './stack'
import { moveToLast, noop, removeFrom } from './utils'

export interface DialogOptions {
  /** Open with `showModal()`, or with `show()` when false. */
  modal?: boolean
  /** Lock the scroll of the page while the dialog is open. */
  lockScroll?: boolean
}

export interface DialogConfig extends Pick<LifecycleConfig, 'owner' | 'defaultOpen' | 'ask' | 'events'> {
  element: () => HTMLDialogElement | undefined
  options: () => DialogOptions
  afterRender: AfterRender
  registry?: Omit<ModalRegistry, 'leaving'>
}

export interface Dialog {
  get: () => Readonly<LifecycleState>
  subscribe: (listener: () => void) => () => void
  setOpen: (open: boolean) => void
  toggle: ModalToggle
  /** Follows the options that changed: the owner's open state and `lockScroll`. */
  sync: () => void
  /** For the native `cancel` event, after the listeners of the user. */
  onCancel: (event: Event) => void
  /** For the native `close` event. */
  onClose: () => void
  mount: () => void
  unmount: () => void
}

export function createDialog({ element, options, afterRender, registry, ...config }: DialogConfig): Dialog {
  const hooks = createHookTransitions({ open: show, close: hide }, afterRender)
  const lifecycle = createLifecycle({ ...config, transitions: hooks })
  const entry: StackEntry = {
    element,
    overlay: () => 'none',
    trapsFocus: () => options().modal ?? true,
    setIndex: noop,
    setOverlayVisible: noop,
  }
  const scroll = createScrollHold(() => undefined)
  let shown: HTMLDialogElement | undefined

  async function show() {
    const el = shown = element()!
    const { modal = true } = options()
    pushToStack(getPage().stack, entry)
    registry?.opened()
    if (!el.open)
      modal ? el.showModal() : el.show()
    if (modal)
      dialogsChanged(dialogs => moveToLast(dialogs, el))
    if (options().lockScroll)
      scroll.hold(true)
    await animationsFinished(el)
  }

  async function hide() {
    const el = element()!
    leaveStack(getPage().stack, entry)
    if (el.open)
      el.close()
    dialogsChanged(dialogs => removeFrom(dialogs, el))
    await animationsFinished(el)
    /** Shown again while it was closing. */
    if (lifecycle.get().open)
      return
    left()
  }

  function left() {
    removeFromStack(getPage().stack, entry)
    registry?.closed()
    scroll.release()
  }

  return {
    get: lifecycle.get,
    subscribe: lifecycle.subscribe,
    setOpen: lifecycle.setOpen,
    toggle: lifecycle.toggle,
    sync() {
      lifecycle.sync()
      if (!options().lockScroll)
        scroll.release()
      else if (lifecycle.get().open)
        scroll.hold(true)
    },
    /** A close request, by Esc or `closedby`: the browser closes the dialog after this event unless it is prevented. */
    onCancel(event) {
      /** The one of a file input inside the dialog bubbles up to it. */
      if (event.defaultPrevented || event.target !== element())
        return
      lifecycle.setOpen(false)
      if (lifecycle.get().open)
        event.preventDefault()
    },
    /** Also fired for a close no cancel asked about first, such as a form with `method="dialog"`. A dialog shown again before this event fired stays open. */
    onClose() {
      if (!element()?.open)
        lifecycle.reportClosed()
    },
    mount() {
      lifecycle.mount()
      hooks.mount()
    },
    unmount() {
      hooks.unmount()
      lifecycle.unmount()
      if (shown)
        dialogsChanged(dialogs => removeFrom(dialogs, shown))
      left()
    },
  }
}

function dialogsChanged(change: (dialogs: (HTMLDialogElement | undefined)[]) => void) {
  const { dialogs, stack } = getPage()
  change(dialogs)
  stack.opened.forEach(entry => entry.dialogsChanged?.())
}

/**
 * Waits for the transitions and animations of the dialog and its `::backdrop`, such as `@starting-style` ones.
 * `subtree` is what reaches the `::backdrop`; the content's own animations and endless ones are not waited for.
 */
function animationsFinished(el: HTMLDialogElement) {
  const animations = el.getAnimations?.({ subtree: true }).filter((animation) => {
    const effect = animation.effect as KeyframeEffect | null
    return effect?.target === el && effect.getComputedTiming().endTime !== Infinity
  }) ?? []
  return Promise.allSettled(animations.map(animation => animation.finished))
}
