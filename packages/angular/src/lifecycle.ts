import type { Signal } from '@angular/core'
import type { AfterRender, Lifecycle, LifecycleConfig, ModalId, ModalLifecycleHooks, ModalStatus, ModalToggle, StoppableEvent } from '@final-modal/core'
import { afterEveryRender, afterNextRender, ApplicationRef, computed, DestroyRef, effect, ElementRef, inject, NgZone, untracked } from '@angular/core'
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
  const zone = inject(NgZone)
  let queue: (() => void)[] = []

  /** After the change detection that rendered: a listener called in it could open one modal after another until Angular gives up, which it does after ten rounds. */
  function flush() {
    const callbacks = queue
    queue = []
    queueMicrotask(() => zone.run(() => callbacks.forEach(callback => callback())))
  }

  return (callback) => {
    if (queue.push(callback) === 1)
      afterNextRender(flush, { injector })
  }
}

type Mountable = Pick<Lifecycle, 'mount' | 'suspend' | 'unmount' | 'sync'>

/** Ties a modal of core to the component that is being created. */
export function injectLifecycle<T extends Mountable>(
  open: () => boolean | null | undefined,
  members: Omit<ModalLifecycleMembers, 'open'> & { lockScroll?: () => unknown },
  create: (config: Omit<LifecycleConfig, 'transitions'>) => T,
): T {
  const host: HTMLElement = inject(ElementRef).nativeElement
  const zone = inject(NgZone)
  const modals = inject(MODALS)
  const slot = inject(Slot, { optional: true })
  /** No input has its value before the first change detection. */
  let ready = false
  let present = false
  const owner = () => ready ? untracked(open) ?? undefined : undefined

  const lifecycle = create({
    owner,
    modals,
    id: () => ready ? untracked(() => members.modalId?.()) : undefined,
    handle: () => untracked(() => {
      if (!slot || !ready || owner() !== undefined)
        return undefined
      if (!slot.modal() && host.isConnected)
        slot.modal.set(members)
      return slot.modal() === members ? slot.handle : undefined
    }),
    afterRender: injectAfterRender(),
    events: {
      openChange: open => members.openChange?.emit(open),
      beforeOpen: event => members.beforeOpen?.emit(event),
      opened: () => members.opened?.emit(),
      beforeClose: event => members.beforeClose?.emit(event),
      closed: () => members.closed?.emit(),
    },
  })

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

  effect(() => {
    open()
    members.modalId?.()
    members.lockScroll?.()
    untracked(() => {
      ready = true
      lifecycle.sync()
      follow()
    })
  })
  afterEveryRender({
    earlyRead() {
      if (host.isConnected !== present)
        zone.run(follow)
    },
  })
  inject(DestroyRef).onDestroy(() => {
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
 *   template: `<dialog #dialog (close)="modal.reportClosed()"><ng-content /></dialog>`,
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
