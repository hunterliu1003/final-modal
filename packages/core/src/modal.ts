import type { Lifecycle, LifecycleConfig, LifecycleState } from './lifecycle'
import type { ModalStack, StackEntry } from './page'
import type { SwipeState } from './swipe'
import type { LayerState, TransitionHost, TransitionRunner } from './transition'
import type { ModalOptions, ModalToggle } from './types'
import type { AfterRender } from './utils'
import { closest, contains } from './dom'
import { createFocus } from './focus'
import { createLifecycle } from './lifecycle'
import { getPage } from './page'
import { createScrollHold } from './scroll'
import { findPressed, isUnderUntrapped, leaveStack, pushToStack, removeFromStack, showTopOverlay } from './stack'
import { createStore } from './store'
import { createSwipe } from './swipe'
import { enterTopLayer, isAboveTopLayer, leaveTopLayer } from './topLayer'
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
  /** A modal dialog makes everything outside it inert, so a modal opened over one has to be rendered inside it. */
  coveringDialog: HTMLDialogElement | undefined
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

/** The lists a platform keeps for its users, such as `useVfm().openedModals`. */
export interface ModalRegistry {
  opened: () => void
  leaving: () => void
  closed: () => void
}

export interface ModalConfig extends Pick<LifecycleConfig, 'owner' | 'defaultOpen' | 'ask'> {
  options: () => ModalOptions
  events: LifecycleConfig['events'] & {
    /** Only when `clickToClose` is false. */
    clickOutside: () => void
  }
  /**
   * Calls back once the last state change is in the DOM. A transition has to have started by then: with none running,
   * the modal counts as opened or closed.
   */
  afterRender: AfterRender
  /** What runs the transitions, for a framework that does not do it itself and report to `layers`. */
  transitions?: (host: TransitionHost) => TransitionRunner
  registry?: ModalRegistry
  /** The stack of the page, or on a server the one of the request that renders. */
  stack?: ModalStack
  /** Rendered by a server: the modal opens, but nothing ever reports it as opened. */
  server?: boolean
  /** Rendered open by a server and being hydrated. */
  hydrating?: boolean
  /** Whether something would clip or cover the modal where it is rendered, so that it has to open in the top layer. */
  topLayer?: (root: HTMLElement) => boolean
  /** The modal this one is declared in, for a framework that mounts what is inside a component before the component itself. */
  parent?: Modal
}

export interface Modal {
  get: () => Readonly<ModalState>
  /** The state a server renders, and hydration starts from, for a framework that must not open the modal while it renders. */
  getInitial: () => Readonly<ModalState>
  subscribe: (listener: () => void) => () => void
  setOpen: (open: boolean) => void
  toggle: ModalToggle
  /** Follows the options that changed: the owner's open state and `lockScroll`. */
  sync: () => void
  /** Tells which elements render the modal, and listens on them. */
  setElement: (name: keyof ModalElements, element: HTMLElement | undefined | null) => void
  /** For a framework that runs the transitions itself. */
  layers: Record<ModalLayer, LayerReport>
  setOverlayVisible: (visible: boolean) => void
  /** Opens a modal that starts open, which `setOpen()` can do earlier, or brings one back after `suspend()`. `rendered` when it is on screen already. */
  mount: (rendered?: boolean) => void
  /** Calls back once it is mounted, right away when it is. */
  whenMounted: (callback: () => void) => void
  /**
   * Gives up what it shares with the page. Mounted again it goes on where it was, without any event.
   * `mayBeGone` is for a framework that cannot tell whether it comes back: React calls every cleanup once in development,
   * and hides a tree without unmounting it. A modal whose element is not in the page a moment later is then unmounted.
   */
  suspend: (mayBeGone?: boolean) => void
  unmount: () => void
}

export function createModal(config: ModalConfig): Modal {
  const { options, events, afterRender, registry, stack = getPage().stack, server = false, hydrating = false, ask, parent } = config
  const elements: ModalElements = {}

  const store = createStore({
    overlayVisible: true,
    index: 0,
    appear: !hydrating,
    coveringDialog: undefined as HTMLDialogElement | undefined,
    swiping: false,
    swipeOffset: 0,
    layers: { content: { shown: false, classes: '' }, overlay: { shown: false, classes: '' } } as ModalState['layers'],
  })

  const lifecycle: Lifecycle = createLifecycle({
    owner: config.owner,
    defaultOpen: config.defaultOpen,
    ask: ask && (answered => ask(() => {
      answered()
      /** Swiped away, but it stays for now. */
      if (lifecycle.get().open)
        swipe.reset()
    })),
    events: {
      ...events,
      stopped(opening) {
        /** Swiped away, but it stays. */
        if (!opening)
          swipe.reset()
        events.stopped(opening)
      },
    },
    transitions: { open: enter, close: leave },
  })

  const entry: StackEntry = {
    element: () => elements.root,
    content: () => elements.content,
    overlay: () => options().hideOverlay ? 'none' : options().overlayBehavior ?? 'auto',
    trapsFocus: () => options().focusTrap !== false,
    covers: () => options().background !== 'interactive',
    setIndex: index => store.set({ index }),
    setOverlayVisible,
    dialogsChanged,
    stackChanged: () => focus.setCovered(isCovered()),
  }

  const focus = createFocus(entry, () => options().focusTrap)
  const scroll = createScrollHold(() => elements.root)
  const swipe = createSwipe({
    element: () => options().showSwipeBanner ? elements.swipeBanner : elements.content,
    content: () => elements.content,
    options,
    update: state => store.set(state),
    close: () => lifecycle.setOpen(false),
  })

  /** Layers whose transition runs for the current change: it is done once the last of them has ended. */
  const running = new Set<ModalLayer>()
  let run = 0
  let startedRun = 0
  let mounted = false
  let suspended = false
  /** Modals inside this one that wait for it to mount. */
  const waiting: (() => void)[] = []
  /** Reports the open or close whose transition is running as done. */
  let done: () => void = noop
  let keys: AbortController | undefined
  /** The root while it is in the top layer. */
  let raised: HTMLElement | undefined

  const layers: Modal['layers'] = { content: layer('content'), overlay: layer('overlay') }
  const runner = config.transitions?.({
    element: name => elements[name],
    update: (name, state) => store.set({ layers: { ...store.get().layers, [name]: state } }),
    report: layers,
    afterRender,
  })

  function enter(finished: () => void) {
    done = finished
    swipe.reset()
    if (!server) {
      focus.rememberOpener()
      listenToKeys()
      store.set({ coveringDialog: getPage().dialogs.at(-1) })
    }
    pushToStack(stack, entry)
    registry?.opened()
    store.set({ overlayVisible: true })
    advance()
  }

  function leave(finished: () => void) {
    done = finished
    leaveStack(stack, entry)
    registry?.leaving()
    focus.blur()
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

  function raise() {
    const { root } = elements
    if (!root?.showPopover || suspended || !lifecycle.get().open)
      return
    if (config.topLayer?.(root) || isAboveTopLayer(stack, entry)) {
      raised = root
      enterTopLayer(root)
    }
  }

  /** Once the open modal is in the DOM, and before it is reported as opened, also when its transitions end within the render. */
  function start() {
    if (suspended || startedRun === run || !lifecycle.get().open)
      return
    startedRun = run
    holdScroll()
    focus.setCovered(isCovered())
    focus.focus()
  }

  function settle() {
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
        release()
        registry?.closed()
        done()
      })
    }
  }

  function mountNow(rendered: boolean) {
    mounted = true
    if (suspended) {
      resume()
    }
    else if (lifecycle.get().open) {
      raise()
      focus.regain()
    }
    else {
      if (rendered)
        store.set({ appear: false })
      lifecycle.mount()
    }
    waiting.splice(0).forEach(callback => callback())
  }

  function resume() {
    suspended = false
    if (!lifecycle.get().open)
      return
    listenToKeys()
    pushToStack(stack, entry)
    registry?.opened()
    afterRender(() => {
      raise()
      showTopOverlay(stack)
      start()
    })
  }

  function letGo() {
    swipe.stop()
    focus.blur()
    release()
    registry?.leaving()
    registry?.closed()
    if (!server)
      queueMicrotask(() => showTopOverlay(stack))
  }

  function unmount() {
    mounted = false
    suspended = false
    lifecycle.unmount()
    run++
    runner?.jump('content', false)
    runner?.jump('overlay', false)
    letGo()
  }

  function release() {
    removeFromStack(stack, entry)
    keys?.abort()
    keys = undefined
    scroll.release()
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

  /** A dialog that does not hold this modal makes it inert. */
  function isCovered() {
    const dialog = getPage().dialogs.at(-1)
    return isUnderUntrapped(stack, entry) || (!!dialog && !!elements.root && !contains(dialog, elements.root))
  }

  function dialogsChanged() {
    const { dialogs } = getPage()
    const { coveringDialog } = store.get()
    /** The dialog it is rendered in closed and hides it: it goes back to its own place, unless it is closing too. */
    if (lifecycle.get().open && coveringDialog && !dialogs.includes(coveringDialog)) {
      store.set({ coveringDialog: dialogs.at(-1) })
      afterRender(() => {
        raise()
        focus.setCovered(isCovered())
        focus.follow()
        elements.content?.focus()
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
  function listenToKeys() {
    keys ??= new AbortController()
    window.addEventListener('keydown', onKeydownCapture, { capture: true, signal: keys.signal })
    window.addEventListener('keydown', onKeydown, { signal: keys.signal })
  }

  function takesEsc(e: KeyboardEvent) {
    /** Esc also ends the composition of an input method. */
    return e.key === 'Escape' && !e.isComposing && findPressed(stack, e) === entry
  }

  /** Inside a dialog, Esc also asks the dialog to close, even when the content keeps the key from getting here. */
  function onKeydownCapture(e: KeyboardEvent) {
    if (!takesEsc(e) || !isInDialog())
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
    if (isInDialog())
      e.preventDefault()
    /** Held down, it would close the modals below one after another. */
    if (!e.repeat && (options().escToClose ?? true))
      lifecycle.setOpen(false)
  }

  function isInDialog() {
    return !!elements.root && !!closest(elements.root, 'dialog')
  }

  let pressed: EventTarget | null = null

  function onMousedown(e: MouseEvent) {
    pressed = e.button === 0 ? e.target : null
    /** It would take the focus out of the modal, and Esc with it. */
    if (e.target === elements.root)
      e.preventDefault()
  }

  /** A click that started on the content and ended on the root must not count as outside. */
  function onMouseup(e: MouseEvent) {
    const outside = pressed === elements.root && e.target === elements.root
    pressed = null
    if (!outside)
      return
    if (options().clickToClose ?? true) {
      lifecycle.setOpen(false)
    }
    else {
      elements.content?.focus()
      events.clickOutside()
    }
  }

  function onSwipeStart(e: MouseEvent | TouchEvent) {
    const { swipeToClose = 'none', showSwipeBanner } = options()
    if ('button' in e && e.button !== 0)
      return
    if (swipeToClose !== 'none' && e.currentTarget === (showSwipeBanner ? elements.swipeBanner : elements.content))
      swipe.onStart(e)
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
    content(element, signal) {
      element.addEventListener('mousedown', onSwipeStart, { passive: true, signal })
      element.addEventListener('touchstart', onSwipeStart, { passive: true, signal })
    },
    overlay: noop,
    swipeBanner(element, signal) {
      element.addEventListener('mousedown', onSwipeStart, { passive: true, signal })
      element.addEventListener('touchstart', onSwipeStart, { passive: true, signal })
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

  const startsOpen = config.owner() ?? config.defaultOpen ?? false
  const layerAtStart: LayerState = { shown: startsOpen, classes: '' }
  const initial = combine(
    { open: startsOpen, status: startsOpen ? 'opened' : 'closed' },
    { ...store.get(), layers: { content: layerAtStart, overlay: layerAtStart } },
  )

  return {
    get,
    getInitial: () => initial,
    subscribe(listener) {
      const stops = [lifecycle.subscribe(listener), store.subscribe(listener)]
      return () => stops.forEach(stop => stop())
    },
    setOpen: lifecycle.setOpen,
    toggle: lifecycle.toggle,
    sync() {
      lifecycle.sync()
      holdScroll()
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
    },
    layers,
    setOverlayVisible,
    mount(rendered = false) {
      const mountThis = () => mountNow(rendered)
      parent ? parent.whenMounted(mountThis) : mountThis()
    },
    whenMounted(callback) {
      mounted ? callback() : waiting.push(callback)
    },
    suspend(mayBeGone = false) {
      const { root } = elements
      mounted = false
      /** Mounted again within the same task, it was only moved, or had its effects run twice: then it keeps everything. */
      queueMicrotask(() => {
        if (mounted || suspended)
          return
        /** Without a root it never rendered, as while its content loads. */
        if (mayBeGone && root && !root.isConnected) {
          unmount()
          return
        }
        suspended = true
        startedRun = 0
        letGo()
        lifecycle.abandon()
      })
    },
    unmount,
  }
}
