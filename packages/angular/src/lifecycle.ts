import type { Signal } from '@angular/core'
import type { AfterRender, Lifecycle, LifecycleConfig, ModalId, ModalLifecycleHooks, ModalStatus, ModalToggle, StoppableEvent } from '@final-modal/core'
import { afterEveryRender, afterNextRender, ApplicationRef, computed, DestroyRef, effect, ElementRef, EnvironmentInjector, ErrorHandler, inject, InjectionToken, NgZone, signal, untracked } from '@angular/core'
import { createHookTransitions, createLifecycle } from '@final-modal/core'
import { MODALS, toState } from './modals'
import { Slot } from './slot'

interface Emitter<T> {
  emit: (value: T) => void
}

/** What a modal component of your own may have, each optional: its inputs and outputs of these names. */
export interface ModalLifecycleMembers {
  /** An `input<boolean>()`. A `model()` keeps what the modal writes into it, and could not tell when nobody holds the open state. */
  open?: (() => boolean | null | undefined) & { set?: never }
  openChange?: Emitter<boolean>
  modalId?: () => ModalId | undefined
  beforeOpen?: Emitter<StoppableEvent>
  opened?: Emitter<void>
  beforeClose?: Emitter<StoppableEvent>
  closed?: Emitter<void>
}

function injectAfterRender(): AfterRender {
  const { injector } = inject(ApplicationRef)
  const destroyRef = injector.get(DestroyRef)
  const zone = inject(NgZone)
  let queue: (() => void)[] = []

  /** After the change detection that rendered: a listener called in it could open one modal after another until Angular gives up, which it does after ten rounds. */
  function flush() {
    const callbacks = queue
    queue = []
    queueMicrotask(() => zone.run(() => callbacks.forEach(callback => callback())))
  }

  return (callback) => {
    /** An application that goes takes one modal after the other away, and each tells the ones that are left. */
    if (destroyRef.destroyed)
      return
    if (queue.push(callback) === 1)
      afterNextRender(flush, { injector })
  }
}

/** Without zone.js, Angular renders some time after an event. An owner that sets `open` back before that is not heard: for Angular, its binding never changed. */
const RENDER_SOON = new InjectionToken('RENDER_SOON', {
  factory() {
    const appRef = inject(ApplicationRef)
    const errorHandler = inject(ErrorHandler)
    const zone = inject(NgZone)
    const { server } = inject(MODALS)
    let isQueued = false

    function render() {
      try {
        if (!appRef.destroyed)
          appRef.tick()
      }
      catch (error) {
        errorHandler.handleError(error)
      }
      finally {
        isQueued = false
      }
    }

    return () => {
      if (server || isQueued)
        return
      isQueued = true
      queueMicrotask(() => zone.run(render))
    }
  },
})

type Tied = Pick<Lifecycle, 'get' | 'subscribe' | 'setOpen' | 'mount' | 'suspend' | 'unmount' | 'sync' | 'whenMounted'>

/** By the elements that have their content in them. */
const modalsByElement = new WeakMap<Node, Tied>()

export function setElementOf(modal: Tied, element: Node) {
  modalsByElement.set(element, modal)
}

/** By its place in the page: what is projected into a modal of another component has no injector of that one. */
function findAround(node: Node): Tied | undefined {
  const parent = node.nodeName === '#document-fragment' ? (node as ShadowRoot).host : node.parentNode
  return parent ? modalsByElement.get(parent) ?? findAround(parent) : undefined
}

/** Ties a modal of core to the component that is being created. */
export function injectLifecycle<T extends Tied>(
  open: () => boolean | null | undefined,
  members: Omit<ModalLifecycleMembers, 'open'> & Partial<Record<'background' | 'focusTrap' | 'hideOverlay' | 'lockScroll' | 'overlayBehavior', () => unknown>>,
  create: (config: Omit<LifecycleConfig, 'transitions'>) => T,
): T {
  const host: HTMLElement = inject(ElementRef).nativeElement
  const zone = inject(NgZone)
  const modals = inject(MODALS)
  const renderSoon = inject(RENDER_SOON)
  const slot = inject(Slot, { optional: true })
  /** No input has its value before the first change detection. */
  let ready = false
  let present = false
  const isFromCode = () => !!slot && slot.modal() === members
  const owner = () => untracked(() => ready && !isFromCode() ? open() ?? undefined : undefined)

  const lifecycle = create({
    owner,
    modals,
    id: () => ready ? untracked(() => members.modalId?.()) : undefined,
    handle: () => untracked(() => {
      if (!slot || !ready)
        return undefined
      /** A server renders it before Angular has put the component into the page. */
      const isInPage = host.isConnected || (modals.server && slot.element.contains(host))
      if (!slot.modal() && isInPage && (slot.taken || open() == null)) {
        slot.modal.set(members)
        slot.taken = true
      }
      return isFromCode() ? slot.handle : undefined
    }),
    awaitsProps: true,
    parent: {
      sync: () => findAround(host)?.sync(),
      whenMounted(callback) {
        const around = findAround(host)
        if (around)
          around.whenMounted(callback)
        else
          callback()
      },
    },
    afterRender: injectAfterRender(),
    events: {
      openChange(open) {
        /** Asked for first, it comes before what a listener waits for. */
        renderSoon()
        members.openChange?.emit(open)
      },
      beforeOpen: event => members.beforeOpen?.emit(event),
      opened: () => members.opened?.emit(),
      beforeClose: event => members.beforeClose?.emit(event),
      closed: () => members.closed?.emit(),
    },
  })
  setElementOf(lifecycle, host)

  /** What is projected into a closed modal exists outside of the page, and so does what a `RouteReuseStrategy` keeps. */
  function follow() {
    const connected = modals.server || host.isConnected
    if (connected === present)
      return
    present = connected
    if (connected)
      lifecycle.mount()
    else
      lifecycle.suspend()
  }

  function update() {
    ready = true
    lifecycle.sync()
    follow()
  }

  const late = signal(0)
  effect(() => {
    open()
    members.modalId?.()
    members.background?.()
    members.focusTrap?.()
    members.hideOverlay?.()
    members.lockScroll?.()
    members.overlayBehavior?.()
    untracked(() => {
      /** The one around it may open in the same change. When that belongs to another component, it only gets its inputs after this. */
      if (findAround(host)?.get().open === false)
        late.update(times => times + 1)
      else
        update()
    })
  })
  const updateLate = effect(() => {
    if (late())
      untracked(update)
  }, { injector: inject(EnvironmentInjector) })

  /**
   * The component of a modal that is opened from code can still close it by an `open` of its own. For that to be a change, this one
   * also has to hold what became of the modal.
   */
  const state = toState(lifecycle)
  let last: boolean | null | undefined
  effect(() => {
    if (!isFromCode())
      return
    state()
    const asked = open()
    untracked(() => {
      const differs = () => open() != null && open() !== lifecycle.get().open
      if (asked !== last && differs())
        lifecycle.setOpen(asked!)
      if (differs())
        members.openChange?.emit(lifecycle.get().open)
      last = open()
    })
  })

  afterEveryRender({
    earlyRead() {
      if (host.isConnected !== present)
        zone.run(follow)
    },
  })
  inject(DestroyRef).onDestroy(() => {
    updateLate.destroy()
    lifecycle.unmount()
    if (slot?.modal() === members)
      slot.modal.set(undefined)
  })

  return lifecycle
}

export interface InjectModalLifecycleReturn {
  isOpen: Signal<boolean>
  status: Signal<ModalStatus>
  close: () => void
  /** Opens or closes it from inside, after `beforeOpen` or `beforeClose` let it. */
  setOpen: (open: boolean) => void
  /** Tells that it already closed by itself, so `beforeClose` is not asked. */
  reportClosed: () => void
  /** Resolves once it has opened or closed. */
  toggle: ModalToggle
}

/**
 * Gives a modal of your own the inputs, outputs and promises of `FinalModal`, so that `injectModal()` and `FinalModals` open it too.
 * The hooks run once the new state has rendered. A promise they return holds `opened` and `closed` back until it settles.
 * They also run, without any event, when an open modal is hidden or removed together with the part of the page it is in, and
 * when that is back.
 *
 * Focus, Esc, the scroll of the page and its place among other modals stay up to you: a native `<dialog>` brings most of that.
 * @example
 * ```ts
 * @Component({
 *   selector: 'app-drawer',
 *   template: `<dialog #dialog (close)="dialog.open || modal.reportClosed()"><ng-content /></dialog>`,
 * })
 * export class Drawer {
 *   readonly open = input<boolean>()
 *   readonly openChange = output<boolean>()
 *   private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog')
 *   protected readonly modal = injectModalLifecycle(this, {
 *     open: () => this.dialog().nativeElement.showModal(),
 *     close: () => this.dialog().nativeElement.close(),
 *   })
 * }
 * ```
 */
export function injectModalLifecycle(members: ModalLifecycleMembers, hooks: ModalLifecycleHooks): InjectModalLifecycleReturn {
  const lifecycle = injectLifecycle(() => members.open?.(), members, (config) => {
    const transitions = createHookTransitions(hooks, config.afterRender)
    const lifecycle = createLifecycle({ ...config, transitions })
    return {
      ...lifecycle,
      mount() {
        lifecycle.mount()
        transitions.mount()
      },
      suspend() {
        transitions.hide()
        lifecycle.suspend()
      },
    }
  })
  const state = toState(lifecycle)
  const { setOpen, reportClosed, toggle } = lifecycle
  return {
    isOpen: computed(() => state().open),
    status: computed(() => state().status),
    close: () => void toggle(false),
    setOpen,
    reportClosed,
    toggle,
  }
}
