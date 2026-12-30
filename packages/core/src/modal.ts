import type { LifecycleConfig, LifecycleEvents, LifecycleState, ModalParent } from './lifecycle'
import type { StackEntry } from './page'
import type { SwipeState } from './swipe'
import type { LayerState, TransitionHost, TransitionRunner } from './transition'
import type { ModalOptions, ModalToggle } from './types'
import { closest, contains, findAll, targetOf } from './dom'
import { createFocus } from './focus'
import { createLifecycle } from './lifecycle'
import { createStack, getPage } from './page'
import { isStray } from './press'
import { createScrollHold } from './scroll'
import { changed, findCovering, findPressed, isUnder, leaveStack, pushToStack, reenterAbove, removeFromStack, showTopOverlay } from './stack'
import { createStore } from './store'
import { createSwipe } from './swipe'
import { enterTopLayer, isAboveTopLayer, isClipped, leaveTopLayer, watchMoves } from './topLayer'
import { noop } from './utils'

export interface ModalState extends LifecycleState, SwipeState {
  /** On screen, from the start of the enter transition to the end of the leave transition. */
  visible: boolean
  /** A leaving modal stays on screen until its transition ends, but the clicks meant for what is underneath must reach it. */
  leaving: boolean
  /** Whether the overlay is to be seen: the one of a modal covered by another is not. */
  overlayShown: boolean
  overlayVisible: boolean
  /** The layers as the transitions of core show them, when `transitions` is set. */
  layers: Record<ModalLayer, LayerState>
  /** Its place among the open modals of the page. */
  index: number
  /** False for the first render of a modal that is on screen already, which must not play its enter transition again. */
  appear: boolean
  /** A modal dialog, or a part of the page in full screen, makes everything outside it inert: a modal opened over one has to be rendered inside it. */
  coveringElement: HTMLElement | undefined
}

export type ModalLayer = 'content' | 'overlay'

/** What whoever runs the transitions reports about one layer. */
export interface LayerReport {
  enterStarted: () => void
  /** Also when it was cancelled: a layer hidden while it enters, such as an overlay covered by a modal opened on top, is done too. */
  enterEnded: () => void
  leaveStarted: () => void
  leaveEnded: () => void
}

export interface ModalElements {
  root?: HTMLElement
  content?: HTMLElement
  overlay?: HTMLElement
  swipeBanner?: HTMLElement
}

export interface ModalConfig extends Omit<LifecycleConfig, 'events' | 'transitions'> {
  options: () => ModalOptions
  events: Partial<LifecycleEvents & {
    /** Only when `clickToClose` is false. */
    clickOutside: () => void
  }>
  /** What runs the transitions, for a framework that does not do it itself and tells `report`. */
  transitions?: (host: TransitionHost) => TransitionRunner
  /** Whether something would clip or cover the modal where it is rendered, so that it has to open in the top layer. */
  topLayer?: (root: HTMLElement) => boolean
}

export interface Modal extends ModalParent {
  get: () => Readonly<ModalState>
  /** The state a server renders, and hydration starts from, for a framework that must not open the modal while it renders. */
  getInitial: () => Readonly<ModalState>
  subscribe: (listener: () => void) => () => void
  setOpen: (open: boolean) => void
  toggle: ModalToggle
  /** Follows the options that changed: the owner's open state, the id, `lockScroll`, `focusTrap`, `background`, `overlayBehavior` and `hideOverlay`. */
  sync: () => void
  /** Tells which elements render the modal, and listens on them. Without an element once that is removed. */
  setElement: (name: keyof ModalElements, element: HTMLElement | undefined | null) => void
  /** For a framework that runs the transitions itself. */
  report: Record<ModalLayer, LayerReport>
  setOverlayVisible: (visible: boolean) => void
  join: () => void
  /**
   * Opens it if it starts open, was opened before, or was asked to open meanwhile. After `suspend()` it goes on where it
   * was, without any event. `rendered` when an open modal is on screen already, which must not enter again: rendered by a server.
   */
  mount: (rendered?: boolean) => void
  /**
   * Hidden together with the part of the page it is in: it gives up what it shares with the page, unless it is mounted again
   * within the same task. Until it is, it closes when asked to, but does not open.
   */
  suspend: () => void
  unmount: () => void
}

export function createModal({ options, events, transitions, topLayer, ...config }: ModalConfig): Modal {
  const { afterRender, modals, parent } = config
  const server = !!modals?.server
  /** On a server that keeps no list for the request, a modal only knows the ones it is declared in. */
  const stack = modals?.stack ?? (server ? parent?.stack ?? createStack() : getPage().stack)
  const elements: ModalElements = {}

  const store = createStore({
    overlayVisible: true,
    index: 0,
    appear: true,
    coveringElement: undefined as HTMLElement | undefined,
    swiping: false,
    swipeOffset: 0,
    swipeProgress: 0,
    layers: { content: { shown: false, classes: '' }, overlay: { shown: false, classes: '' } } as ModalState['layers'],
  })

  const lifecycle = createLifecycle({ ...config, events, transitions: { open: enter, close: leave, release, resume } })

  const entry: StackEntry = {
    element: () => elements.root,
    content: () => elements.content,
    overlay: () => options().hideOverlay ? 'none' : options().overlayBehavior ?? 'auto',
    trapsFocus: () => options().focusTrap !== false,
    covers: () => options().background !== 'interactive',
    awaitsFocus: () => !focus.hasStarted(),
    setIndex: index => store.set({ index }),
    setOverlayVisible,
    dialogsChanged: followCovering,
    reenter() {
      if (raised)
        leaveTopLayer(raised)
      goUp()
      focus.regain()
    },
    stackChanged() {
      /** Nothing covers one that leaves, but its trap is not to start any more. */
      if (lifecycle.get().open)
        focus.setCovered(isCovered())
    },
  }

  const focus = createFocus(entry, () => options().focusTrap, afterRender)
  const scroll = createScrollHold(() => elements.root)
  const swipe = createSwipe({
    element: () => options().showSwipeBanner ? elements.swipeBanner : elements.content,
    content: () => elements.content,
    options,
    update: state => store.set(state),
    close() {
      lifecycle.setOpen(false)
      afterRender(() => {
        /** Swiped away, but it stays. */
        if (lifecycle.get().open)
          swipe.goBack()
      })
    },
  })

  /** Layers whose transition runs for the current change: it is done once the last of them has ended. */
  const running = new Set<ModalLayer>()
  let run = 0
  let startedRun = 0
  let settledRun = 0
  let suspended = false
  /** Reports the open or close whose transition is running as done. */
  let done: () => void = noop
  let listening: AbortController | undefined
  /** What was in full screen when it opened, for as long as it is. A video that goes there later covers the modal like the rest of the page. */
  let full: Element | null = null
  /** The root while it is in the top layer. */
  let raised: HTMLElement | undefined
  let moves: MutationObserver | undefined
  let lastOverlay: ReturnType<StackEntry['overlay']> | undefined

  const report: Modal['report'] = { content: layer('content'), overlay: layer('overlay') }
  const runner = transitions?.({
    element: name => elements[name],
    update: (name, state) => store.set({ layers: { ...store.get().layers, [name]: state } }),
    report,
    afterRender,
  })

  function enter(finished: () => void) {
    done = finished
    swipe.goBack()
    if (!server) {
      if (elements.root)
        elements.root.inert = false
      focus.rememberOpener()
      listen()
      full = document.fullscreenElement
    }
    pushToStack(stack, entry)
    store.set({ overlayVisible: true, coveringElement: findCovering(stack, entry, full) })
    advance()
  }

  function leave(finished: () => void) {
    done = finished
    swipe.letGo()
    leaveStack(stack, entry)
    focus.blur()
    const { root } = elements
    /** Focus that comes in now would go away with it, such as to a field that turns out to be wrong. */
    focus.afterReturn(() => {
      if (root && !lifecycle.get().open)
        root.inert = true
    })
    advance()
  }

  function advance() {
    running.clear()
    const current = ++run
    /** Before the transition starts, which would otherwise start again. */
    if (!server)
      afterRender(raise)
    showLayers()
    if (server)
      return
    afterRender(() => showTopOverlay(stack))
    afterRender(() => {
      store.set({ appear: true })
      if (current !== run)
        return
      start()
      if (running.size === 0)
        settle()
    })
  }

  function showLayers() {
    const { open } = lifecycle.get()
    const { overlayVisible, appear } = store.get()
    const show = server || !appear ? runner?.jump : runner?.show
    show?.('content', open)
    show?.('overlay', open && overlayVisible)
  }

  /** Tells whether it went into the top layer, above everything in there. */
  function goUp(): boolean {
    const { root } = elements
    if (!root?.showPopover || !root.isConnected || suspended || !lifecycle.get().open)
      return false
    if (root !== raised && !topLayer?.(root) && !isAboveTopLayer(stack, entry) && !isCaught(root))
      return false
    if (root !== raised) {
      raised = root
      moves?.disconnect()
      moves = watchMoves(root, raise)
    }
    return enterTopLayer(root)
  }

  /** By a transform of what it was moved into, or of the page itself. */
  function isCaught(root: HTMLElement) {
    const { parentElement } = root
    return (parentElement === root.ownerDocument.body || parentElement === store.get().coveringElement) && isClipped(root)
  }

  function raise() {
    if (!goUp())
      return
    reenterAbove(stack, entry)
    focus.regain()
  }

  /** Once the open modal is in the DOM, and before it is reported as opened, also when its transitions end within the render. */
  function start() {
    if (suspended || startedRun === run || !lifecycle.get().open)
      return
    startedRun = run
    /** The keys pressed in the document of an iframe do not leave it. */
    const { defaultView } = elements.root?.ownerDocument ?? document
    if (defaultView && defaultView !== window)
      listen(defaultView)
    holdScroll()
    focus.setCovered(isCovered())
    focus.focus()
  }

  function settle() {
    /** Layers whose transitions end within the same call each find that none runs any more. */
    if (settledRun === run)
      return
    settledRun = run
    const { status } = lifecycle.get()
    if (status === 'opening') {
      start()
      done()
    }
    else if (status === 'closing') {
      const current = run
      focus.afterReturn(() => {
        if (current !== run)
          return
        letGo()
        done()
      })
    }
  }

  function resume() {
    suspended = false
    if (!lifecycle.get().open)
      return
    listen()
    pushToStack(stack, entry)
    /** Dialogs may have opened and closed meanwhile. */
    store.set({ coveringElement: findCover() })
    afterRender(() => {
      raise()
      showTopOverlay(stack)
      start()
    })
  }

  function release(gone: boolean) {
    suspended = !gone
    startedRun = 0
    if (gone) {
      run++
      runner?.jump('content', false)
      runner?.jump('overlay', false)
    }
    else {
      focus.keep()
    }
    /** First, as in `leave()`: focus-trap 8 no longer gives the focus back once the trap below has resumed after this one ended. */
    leaveStack(stack, entry)
    focus.blur()
    letGo()
    if (!server)
      queueMicrotask(() => showTopOverlay(stack))
  }

  function letGo() {
    swipe.reset()
    removeFromStack(stack, entry)
    listening?.abort()
    listening = undefined
    scroll.release()
    moves?.disconnect()
    moves = undefined
    if (raised)
      leaveTopLayer(raised)
    raised = undefined
  }

  function holdScroll() {
    const { lockScroll = true, reserveScrollBarGap = true } = options()
    if (!lockScroll)
      scroll.release()
    else if (lifecycle.get().open && startedRun === run)
      scroll.hold(reserveScrollBarGap)
  }

  function setOverlayVisible(overlayVisible: boolean) {
    store.set({ overlayVisible })
    showLayers()
  }

  /** One that was covered may have hidden it, and those below may show theirs instead. */
  function syncOverlay() {
    const overlay = entry.overlay()
    if (lastOverlay && lastOverlay !== overlay) {
      setOverlayVisible(true)
      showTopOverlay(stack)
    }
    lastOverlay = overlay
  }

  /** A dialog that does not hold this modal makes it inert. */
  function isCovered() {
    const dialog = getPage().dialogs.at(-1)
    return isUnder(stack, entry) || (!!dialog && !!elements.root && !contains(dialog, elements.root))
  }

  function findCover() {
    if (full !== document.fullscreenElement)
      full = null
    return findCovering(stack, entry, full)
  }

  function followCovering() {
    const coveringElement = findCover()
    /** The dialog it is rendered in closed and hides it, or the one it opened together with is shown now and covers it. */
    if (lifecycle.get().open && coveringElement !== store.get().coveringElement) {
      store.set({ coveringElement })
      afterRender(() => {
        raise()
        focus.setCovered(isCovered())
        focus.follow()
        focus.regain()
      })
      return
    }
    focus.setCovered(isCovered())
  }

  function layer(name: ModalLayer): LayerReport {
    function started(status: 'opening' | 'closing') {
      if (lifecycle.get().status === status)
        running.add(name)
    }
    function ended(status: 'opening' | 'closing') {
      if (lifecycle.get().status !== status)
        return
      running.delete(name)
      if (running.size === 0)
        settle()
    }
    return {
      enterStarted: () => started('opening'),
      enterEnded: () => ended('opening'),
      leaveStarted: () => started('closing'),
      leaveEnded: () => ended('closing'),
    }
  }

  /** On window: React, Solid and Svelte call a handler of the content later than a listener on the modal, and it has to come first to keep Esc for itself. */
  function listen(target: Window = window) {
    listening ??= new AbortController()
    const { signal } = listening
    target.document.addEventListener('fullscreenchange', followCovering, { signal })
    target.addEventListener('keydown', (e) => {
      onKeydownCapture(e)
      /** Behind what a popup in the modal has put on window since it opened. */
      target.removeEventListener('keydown', onKeydown)
      target.addEventListener('keydown', onKeydown, { signal })
    }, { capture: true, signal })
  }

  function takesEsc(e: KeyboardEvent) {
    /** Esc also drops the word of an input method. Safari sends it a moment later, when only its code still tells. */
    return e.key === 'Escape' && !e.isComposing && e.keyCode !== 229 && findPressed(stack, e) === entry
  }

  /** The controls in the modal that say that something is open: a select, a menu, a popover, or a section that Esc leaves alone. */
  const findExpanded = () => findAll(elements.root, '[aria-expanded="true"]')
  let expanded: HTMLElement[] = []

  /** The browser closes them with Esc, one after another, and a dialog only then. */
  function hasPopover() {
    return findAll(elements.root, '[popover]').some(element => element.popover !== 'manual' && element.matches(':popover-open'))
      /** The list of a select with `appearance: base-select` is one, too. */
      || (!!globalThis.CSS?.supports?.('selector(:open)') && findAll(elements.root, 'select:open').length > 0)
  }

  /** Inside a dialog, Esc also asks the dialog to close, even when the content keeps the key from getting here. */
  function onKeydownCapture(e: KeyboardEvent) {
    if (!takesEsc(e))
      return
    expanded = findExpanded()
    if (!isInDialog())
      return
    for (const name of ['stopPropagation', 'stopImmediatePropagation'] as const) {
      const stop = e[name]
      e[name] = () => {
        e.preventDefault()
        stop.call(e)
      }
    }
  }

  function onKeydown(e: KeyboardEvent) {
    const { handled } = getPage()
    if (!takesEsc(e) || handled.has(e))
      return
    handled.add(e)
    if (hasPopover())
      return
    const before = expanded
    const hasClosedOne = () => findExpanded().length < before.length
    /** Without a popup, an app can prevent the default of every Esc, and count on its modals closing all the same. */
    const isForPopup = hasClosedOne() || (e.defaultPrevented && before.some(control => control.matches('[aria-haspopup], [role="combobox"]')))
    if (isInDialog())
      e.preventDefault()
    /** Held down, it would close the modals below one after another. */
    if (isForPopup || e.repeat || !(options().escToClose ?? true))
      return
    if (before.length === 0) {
      lifecycle.setOpen(false)
      return
    }
    /** A popup with a `CloseWatcher` only closes once the browser is done with the key. */
    setTimeout(() => {
      if (!hasClosedOne())
        lifecycle.setOpen(false)
    })
  }

  function isInDialog() {
    return !!elements.root && !!closest(elements.root, 'dialog')
  }

  let pressed: EventTarget | null = null
  let scrollTop: number | undefined

  /** Where the root scrolls its content, and has a scrollbar that takes room: between its content and its border. */
  function isOnScrollbar({ clientX, clientY }: MouseEvent, root: HTMLElement) {
    const { left, top, width, height } = root.getBoundingClientRect()
    const { borderLeftWidth, borderRightWidth, borderBottomWidth } = getComputedStyle(root)
    const { offsetWidth, offsetHeight, clientLeft, clientTop, clientWidth, clientHeight } = root
    /** Unlike these sizes, the event and the rectangle have the `zoom` of the page in them. */
    const x = (clientX - left) * offsetWidth / width
    const y = (clientY - top) * offsetHeight / height
    const isBetween = (at: number, start: number, end: number) => at >= start && at < end
    return isBetween(x, clientLeft + clientWidth, offsetWidth - Number.parseFloat(borderRightWidth))
      || isBetween(x, Number.parseFloat(borderLeftWidth), clientLeft)
      || isBetween(y, clientTop + clientHeight, offsetHeight - Number.parseFloat(borderBottomWidth))
  }

  function onMousedown(e: MouseEvent) {
    pressed = e.button === 0 && !isStray() ? targetOf(e) : null
    if (pressed && pressed === elements.root && isOnScrollbar(e, elements.root))
      pressed = null
    scrollTop = elements.root?.scrollTop
    /** It would take the focus out of the modal, and Esc with it. */
    if (targetOf(e) === elements.root)
      e.preventDefault()
  }

  /** A click that started on the content and ended on the root must not count as outside. */
  function onMouseup(e: MouseEvent) {
    /** The scrollbar of macOS lies over the content, and only shows by what it does. */
    const outside = pressed === elements.root && targetOf(e) === elements.root && scrollTop === elements.root?.scrollTop
    pressed = null
    if (!outside)
      return
    if (options().clickToClose ?? true) {
      lifecycle.setOpen(false)
    }
    else {
      elements.content?.focus()
      events.clickOutside?.()
    }
  }

  /** The bar at the edge a swipe to close starts from would start the gesture of the browser as well. */
  function onBannerTouchstart(e: TouchEvent) {
    const { preventNavigationGestures, swipeToClose } = options()
    const bar = swipeToClose === 'left' ? 'back' : swipeToClose === 'right' && 'forward'
    if (preventNavigationGestures || (e.target as Element).classList.contains(`vfm-swipe-banner-${bar}`))
      e.preventDefault()
  }

  const listeners: Record<keyof ModalElements, (element: HTMLElement, signal: AbortSignal) => void> = {
    root(element, signal) {
      element.addEventListener('mousedown', onMousedown, { capture: true, signal })
      element.addEventListener('mouseup', onMouseup, { signal })
    },
    content: swipe.listen,
    overlay: noop,
    swipeBanner(element, signal) {
      swipe.listen(element, signal)
      element.addEventListener('touchstart', onBannerTouchstart, { passive: false, signal })
    },
  }
  const attached: Partial<Record<keyof ModalElements, AbortController>> = {}

  function combine(life: LifecycleState, own: ReturnType<typeof store.get>): ModalState {
    return {
      ...life,
      ...own,
      visible: life.status !== 'closed',
      leaving: life.status === 'closing',
      overlayShown: life.open && own.overlayVisible,
    }
  }

  let state: ModalState
  let from: [object, object] | undefined

  /** One object for as long as nothing changed, the way an external store binding compares it. */
  function get(): ModalState {
    const life = lifecycle.get()
    const own = store.get()
    if (from?.[0] !== life || from[1] !== own) {
      from = [life, own]
      state = combine(life, own)
    }
    return state
  }

  let initial: ModalState | undefined

  function createInitial() {
    const open = config.owner() ?? config.handle?.()?.get().open ?? config.defaultOpen?.() ?? false
    const layer: LayerState = { shown: open, classes: '' }
    return combine({ open, status: open ? 'opened' : 'closed' }, { ...store.get(), layers: { content: layer, overlay: layer } })
  }

  return {
    get,
    getInitial: () => initial ??= createInitial(),
    subscribe(listener) {
      const stops = [lifecycle.subscribe(listener), store.subscribe(listener)]
      return () => stops.forEach(stop => stop())
    },
    setOpen: lifecycle.setOpen,
    toggle: lifecycle.toggle,
    sync() {
      lifecycle.sync()
      holdScroll()
      syncOverlay()
      if (lifecycle.get().open && startedRun === run)
        focus.sync()
      changed(stack)
    },
    setElement(name, element) {
      if ((element ?? undefined) === elements[name])
        return
      attached[name]?.abort()
      elements[name] = element ?? undefined
      if (!element)
        return
      attached[name] = new AbortController()
      listeners[name](element, attached[name].signal)
      /** Rendered again in another place. Vue tells before it has put it there. */
      if (name === 'root' && lifecycle.get().open && startedRun === run) {
        afterRender(() => {
          raise()
          focus.follow()
          focus.regain()
        })
      }
    },
    report,
    setOverlayVisible,
    stack,
    join: lifecycle.join,
    mount(rendered = false) {
      if (rendered && !lifecycle.get().open)
        store.set({ appear: false })
      lifecycle.mount()
      lifecycle.whenMounted(() => {
        if (!lifecycle.get().open) {
          /** Nothing was on screen after all. */
          store.set({ appear: true })
          return
        }
        raise()
        focus.regain()
      })
    },
    whenMounted: lifecycle.whenMounted,
    suspend: lifecycle.suspend,
    unmount: lifecycle.unmount,
  }
}
