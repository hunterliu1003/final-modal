import type { Binding, ComponentRef, EffectRef, EmbeddedViewRef, Signal, Type } from '@angular/core'
import type { ModalCloseResult, ModalOpenResult, ModalStatus } from '@final-modal/core'
import type { ComponentInputs, ComponentOutputs } from './component-types'
import { afterNextRender, ApplicationRef, assertInInjectionContext, computed, createComponent, DestroyRef, effect, EnvironmentInjector, ErrorHandler, inject, Injector, inputBinding, NgZone, outputBinding, reflectComponentType, signal, untracked, ViewContainerRef } from '@angular/core'
import { createModalHandle } from '@final-modal/core'
import { MODALS, toState } from './modals'
import { Slot } from './slot'

export interface InjectModalOptions<C, Inputs extends object = ComponentInputs<C>, Outputs extends object = ComponentOutputs<C>> {
  /** What to render: a component that renders one modal, others only inside that one, or uses `injectModalLifecycle()`. */
  component: Type<C>
  /**
   * Its inputs, as far as they are known before it opens: `open()` takes the others. A function of signals keeps them up to date
   * while the modal is open. It has to return the same keys each time, with `undefined` for what is not known yet.
   *
   * The types know the inputs that are signals. One of `@Input()` goes into `bindings`: `inputBinding('name', () => 'Ada')`.
   */
  inputs?: Inputs | (() => Inputs)
  /** Listeners for its outputs. */
  outputs?: Outputs
  /** For what `inputs` and `outputs` cannot say, such as `twoWayBinding()`. */
  bindings?: Binding[]
  /** Keep it mounted after it has closed, and after the component that called `injectModal()` is gone. Call `destroy()` when it is no longer needed. */
  keepMounted?: boolean
  /** Open right away. */
  defaultOpen?: boolean
}

export interface InjectModalReturn<C, Inputs extends object = ComponentInputs<C>> {
  /**
   * Resolves once it has opened, or with why it did not. Rejects when the modal cannot render, as without one of its required
   * inputs. The inputs given here go over the ones in the options until the next `open()`. A modal that is mounted already is
   * created again when it gets other inputs than the last time.
   */
  open: (inputs?: Partial<Inputs>) => Promise<ModalOpenResult>
  /** Resolves once it has closed, or with why it did not. */
  close: () => Promise<ModalCloseResult>
  /** Takes it away at once, without its transition and its events. It can be opened again. */
  destroy: () => void
  /** Where it is right now. */
  status: Signal<ModalStatus>
}

/**
 * Creates a modal to open from code. It renders next to the component that calls this, and sees what that component provides.
 * In a service it renders at the end of the body.
 * @example
 * ```ts
 * private readonly confirm = injectModal({
 *   component: ConfirmModal,
 *   outputs: { confirmed: () => this.delete() },
 * })
 *
 * ask() {
 *   this.confirm.open({ title: 'Delete the file?' })
 * }
 * ```
 */
export function injectModal<C, Inputs extends object = ComponentInputs<C>, Outputs extends object = ComponentOutputs<C>>(options: InjectModalOptions<C, NoInfer<Inputs>, NoInfer<Outputs>>): InjectModalReturn<C, Inputs> {
  assertInInjectionContext(injectModal)
  const { component, inputs, outputs, bindings = [], keepMounted = false, defaultOpen } = options
  const { server } = inject(MODALS)
  const injector = inject(Injector)
  const environmentInjector = inject(EnvironmentInjector)
  const appRef = inject(ApplicationRef)
  const destroyRef = inject(DestroyRef)
  const errorHandler = inject(ErrorHandler)
  const zone = inject(NgZone)
  /** Injected in time: hydration does not expect a container that the server did not have. */
  const container = keepMounted ? null : inject(ViewContainerRef, { optional: true })

  /** Given to `open()`, over the others. */
  const opened = signal<Partial<Inputs>>({})
  const values = computed(() => ({ ...(typeof inputs === 'function' ? (inputs as () => Inputs)() : inputs), ...opened() }) as Record<string, unknown>)
  const names = () => Object.keys(untracked(values)).sort().join()
  let current: { ref: ComponentRef<C>, names: string } | undefined

  const handle = createModalHandle({ keepAlive: () => keepMounted, server, attach, detach })
  const state = toState(handle)

  function attach() {
    if (current)
      return true
    const inPlace = container && !destroyRef.destroyed
    /** Hydration would not find what a server puts into the body. */
    if (!inPlace && server)
      return false

    const options = { directives: [Slot], bindings: [...bindingsOf(component, values, outputs), ...bindings] }
    const ref = inPlace
      ? container.createComponent(component, { ...options, injector })
      : createComponent(component, { ...options, environmentInjector, elementInjector: injector })
    if (!inPlace) {
      document.body.append(...nodesOf(ref))
      appRef.attachView(ref.hostView)
    }
    /** With `keepMounted`, it may still be there when the application goes. */
    ref.onDestroy(() => {
      if (current?.ref !== ref)
        return
      /** Angular destroys it already. Once more from here, and Angular would leave out the rest of the page. */
      current = undefined
      destroy()
    })
    const slot = ref.injector.get(Slot)
    slot.handle = handle
    slot.keepMounted = keepMounted
    current = { ref, names: names() }
    return true
  }

  /** The CDK puts only the element of a component into an overlay. Angular then finds no place next to it for what that creates. */
  function place() {
    /** A comment for a directive on an `<ng-template>`. */
    const creator: ChildNode | undefined = container?.element.nativeElement
    if (!current || current.ref.hostView.destroyed || !creator?.isConnected || current.ref.location.nativeElement.isConnected)
      return
    creator.after(...nodesOf(current.ref))
    /** It looks for its place in the page after a render, and this may come after the last one. */
    current.ref.changeDetectorRef.markForCheck()
  }

  function detach() {
    const ref = current?.ref
    current = undefined
    /** A stopped `beforeOpen` gets here during the change detection of what goes, which Angular would go on with. */
    queueMicrotask(() => ref?.destroy())
  }

  /** Not left to Angular, which would fail again with each change detection, and not get to the rest of the page. */
  function render<T>(show: () => T): T {
    /** What the modal creates later stays in the zone of this moment. */
    return zone.run(() => {
      try {
        const shown = show()
        place()
        current?.ref.changeDetectorRef.detectChanges()
        return shown
      }
      catch (error) {
        destroy()
        throw error
      }
    })
  }

  /** Not at once: `inputs` may read the ones of the component that calls this, which come with the first change detection. */
  const start: EffectRef | undefined = defaultOpen
    ? effect(() => {
        start?.destroy()
        untracked(() => {
          try {
            render(handle.start)
          }
          catch (error) {
            errorHandler.handleError(error)
          }
        })
      })
    : undefined

  function destroy() {
    const ref = current?.ref
    start?.destroy()
    handle.destroy()
    ref?.destroy()
  }
  destroyRef.onDestroy(() => keepMounted || destroy())

  return {
    open: (inputs = {}) => untracked(() => new Promise((resolve, reject) => {
      render(() => {
        opened.set(inputs)
        /** Angular binds inputs only when it creates a component. */
        if (current && current.names !== names()) {
          detach()
          attach()
        }
        return handle.open()
      }).then(resolve, reject)
      /** Called while its component is created, the modal waits until that is in the page. */
      if (current && !current.ref.location.nativeElement.isConnected) {
        afterNextRender(() => {
          try {
            render(() => {})
          }
          catch (error) {
            reject(error)
          }
        }, { injector })
      }
    })),
    close() {
      start?.destroy()
      return handle.close()
    },
    destroy,
    status: computed(() => state().status),
  }
}

/** Its element, and the anchor next to it for a modal that it creates itself. */
function nodesOf({ hostView }: ComponentRef<unknown>): Node[] {
  return (hostView as EmbeddedViewRef<unknown>).rootNodes
}

/** Angular takes the names of a template, and the types here know the ones of the class. */
function bindingsOf(component: Type<unknown>, values: () => Record<string, unknown>, listeners: object = {}): Binding[] {
  const { inputs, outputs } = reflectComponentType(component)!
  const inputNames = new Map(inputs.map(({ propName, templateName }) => [propName, templateName]))
  /** A model is both. */
  const outputNames = new Map(outputs.map(({ propName, templateName }) => [inputNames.has(propName) ? `${propName}Change` : propName, templateName]))
  return [
    ...Object.keys(untracked(values)).map(name => inputBinding(inputNames.get(name) ?? name, () => values()[name])),
    ...Object.entries(listeners).map(([name, listener]) => outputBinding(outputNames.get(name) ?? name, listener)),
  ]
}
