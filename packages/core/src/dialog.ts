import type { LifecycleConfig, LifecycleState, ModalParent } from './lifecycle'
import type { StackEntry } from './page'
import type { ModalToggle } from './types'
import { contains, getActiveElement } from './dom'
import { findOpener, lastFocusedIn, returnTarget } from './focus'
import { createHookTransitions, createLifecycle } from './lifecycle'
import { getPage } from './page'
import { isStray } from './press'
import { createScrollHold } from './scroll'
import { leaveStack, pushToStack, reenterAbove, removeFromStack } from './stack'
import { watchMoves } from './topLayer'
import { willEnd } from './transition'
import { moveToLast, noop, removeFrom } from './utils'

export interface DialogOptions {
  /**
   * Open with `showModal()`, or with `show()` when false.
   * @default true
   */
  modal?: boolean | undefined
  /**
   * Lock the scroll of the page while the dialog is open.
   * @default false
   */
  lockScroll?: boolean | undefined
}

export interface DialogConfig extends Omit<LifecycleConfig, 'transitions'> {
  options: () => DialogOptions
}

export interface Dialog extends ModalParent {
  get: () => Readonly<LifecycleState>
  subscribe: (listener: () => void) => () => void
  setOpen: (open: boolean) => void
  toggle: ModalToggle
  /** Follows the options that changed: the owner's open state, the id and `lockScroll`. */
  sync: () => void
  /** Tells which `<dialog>` it is, once that is in the page. */
  setElement: (element: HTMLDialogElement | undefined | null) => void
  /** For the native `cancel` event, after the listeners of the user. */
  onCancel: (event: Event) => void
  /** For the native `close` event. `tell` calls the listeners of the user, unless the dialog only closed because the part of the page it is in was hidden or moved. */
  onClose: (tell: () => void) => void
  join: () => void
  /** Also after it was moved in the page. */
  mount: () => void
  /** Like the one of a modal. */
  suspend: () => void
  unmount: () => void
}

export function createDialog({ options, ...config }: DialogConfig): Dialog {
  const { stack } = getPage()
  const server = !!config.modals?.server
  const isModal = () => options().modal ?? true
  const hooks = createHookTransitions({ open: show, close: hide }, config.afterRender)
  const lifecycle = createLifecycle({
    ...config,
    transitions: {
      open(done) {
        if (!server)
          entry.opener = findOpener(element) ?? entry.opener
        kept = undefined
        takePlace()
        hooks.open(done)
      },
      close(done) {
        leaveStack(stack, entry)
        /** Before the next render: a modal that opens in it would go into this dialog, and be created again once that has closed. */
        conceal()
        hooks.close(done)
      },
      release(gone) {
        hidden = !gone
        kept = gone ? undefined : lastFocusedIn(element)
        hooks.release(gone)
        letGo()
      },
      resume() {
        hidden = false
        if (!lifecycle.get().open)
          return
        takePlace()
        display()
      },
    },
  })
  const entry: StackEntry = {
    element: () => element,
    overlay: () => 'none',
    trapsFocus: isModal,
    covers: isModal,
    setIndex: noop,
    setOverlayVisible: noop,
    reenter() {
      if (showing && element?.open && isModal())
        enter(true)
    },
  }
  const scroll = createScrollHold(() => undefined)
  let element: HTMLDialogElement | undefined
  /** Shown and not closed by this one: a `close` event that comes later, when it opens again, is about the last time. */
  let showing = false
  let hidden = false
  /** What had the focus in it, to get it back when the dialog is shown again: the browser gives it to the first control. */
  let kept: HTMLElement | undefined
  /** `close` events to come that nobody hears of. */
  let silent = 0
  let moves: MutationObserver | undefined

  /** Before it renders: a modal that opens together with it goes above it, and into it. */
  function takePlace() {
    if (server)
      return
    pushToStack(stack, entry)
    if (element && isModal())
      dialogsChanged(dialogs => moveToLast(dialogs, element))
  }

  async function show() {
    display()
    await animationsFinished(element!)
  }

  function display() {
    /** Later, by `resume()`. */
    if (hidden)
      return
    showing = true
    if (enter())
      reenterAbove(stack, entry)
  }

  /** Tells whether it went into the top layer, above everything in there. */
  function enter(again = false): boolean {
    const el = element
    /** The part of the page it is in can be gone a little before `suspend()` tells. */
    if (!el?.isConnected)
      return false
    const goesUp = isModal() && (again || !el.matches(':modal'))
    if (goesUp && el.open) {
      silent++
      kept = lastFocusedIn(el)
      el.close()
      const from = entry.opener?.element as HTMLElement | undefined
      /** The browser gives the focus back to what has it now, and the dialog lost it when it was moved. */
      from?.focus({ preventScroll: true })
    }
    if (!el.open)
      isModal() ? el.showModal() : el.show()
    kept?.focus({ preventScroll: true })
    kept = undefined
    if (entry.opener)
      getPage().openers.set(el, entry.opener)
    if (isModal())
      dialogsChanged(dialogs => moveToLast(dialogs, el))
    if (options().lockScroll)
      scroll.hold(true)
    /** The DOM of a unit test has no top layer to fall out of: there it would be shown again with every change of the page. */
    if (el.matches(':modal'))
      moves ??= watchMoves(el, moved)
    return goesUp
  }

  /** It is still open then, but not modal. One that the browser has closed is not open either, before its `close` event comes. */
  function moved() {
    if (showing && element?.open && isModal() && !element.matches(':modal'))
      display()
  }

  function conceal() {
    const wasShowing = showing
    showing = false
    moves?.disconnect()
    moves = undefined
    if (element?.open)
      element.close()
    dialogsChanged(dialogs => removeFrom(dialogs, element))
    if (wasShowing)
      giveFocusBack()
  }

  /** The browser does so itself, but not when the dialog has left the page, and not to a button that a click did not focus, as in Safari. */
  function giveFocusBack() {
    const focused = getActiveElement()
    if (!(contains(element, focused) || (isModal() && (!focused || focused === document.body))))
      return
    const target = returnTarget(entry)
    if (target)
      target.focus({ preventScroll: true })
  }

  async function hide() {
    await animationsFinished(element!)
    /** Shown again while it was closing. */
    if (!lifecycle.get().open)
      left()
  }

  function left() {
    removeFromStack(stack, entry)
    scroll.release()
  }

  /** Closed as well: a modal dialog that is hidden while open leaves the page inert. */
  function letGo() {
    if (element?.open)
      silent++
    conceal()
    left()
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
      else if (showing)
        scroll.hold(true)
    },
    setElement(next) {
      if (!next)
        return
      /** Another one took its place: it would go on covering the modals of the page. */
      if (element && next !== element)
        dialogsChanged(dialogs => removeFrom(dialogs, element))
      element = next
      hooks.mount()
    },
    /** A close request, by Esc or `closedby`: the browser closes the dialog after this event unless it is prevented. */
    onCancel(event) {
      /** The one of a file input inside the dialog bubbles up to it. */
      if (event.defaultPrevented || event.target !== element)
        return
      try {
        if (!isStray())
          lifecycle.setOpen(false)
      }
      /** A listener that throws stops it as well. */
      finally {
        if (lifecycle.get().open)
          event.preventDefault()
      }
    },
    /** Also fired for a close no cancel asked about first, such as a form with `method="dialog"`. A dialog shown again before this event fired stays open. */
    onClose(tell) {
      if (silent > 0) {
        silent--
        return
      }
      tell()
      if (showing && !element?.open)
        lifecycle.reportClosed()
    },
    join: lifecycle.join,
    mount() {
      lifecycle.mount()
      lifecycle.whenMounted(() => {
        if (showing && !element?.open)
          display()
        moved()
      })
    },
    whenMounted: lifecycle.whenMounted,
    suspend: lifecycle.suspend,
    unmount: lifecycle.unmount,
  }
}

function dialogsChanged(change: (dialogs: (HTMLDialogElement | undefined)[]) => void) {
  const { dialogs, stack } = getPage()
  change(dialogs)
  const placeOf = (dialog: HTMLDialogElement) => stack.opened.findIndex(entry => entry.element() === dialog)
  dialogs.sort((one, other) => placeOf(one) - placeOf(other))
  stack.opened.forEach(entry => entry.dialogsChanged?.())
}

/**
 * Waits for the transitions and animations of the dialog and its `::backdrop`, such as `@starting-style` ones.
 * `subtree` is what reaches the `::backdrop`; the content's own animations are not waited for.
 */
function animationsFinished(el: HTMLDialogElement) {
  const animations = el.getAnimations?.({ subtree: true })
    .filter(animation => (animation.effect as KeyframeEffect | null)?.target === el && willEnd(animation)) ?? []
  return Promise.allSettled(animations.map(animation => animation.finished))
}
