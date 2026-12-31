import type { ModalStack } from '@final-modal/core'
import type { App, Component, ComputedRef, Ref } from 'vue'
import type { TemplateState } from 'vue-use-template'
import type { ModalExposed, ModalId, Vfm, VfmToggle } from './types'
import { createStack, trackPresses } from '@final-modal/core'
import { hasInjectionContext, inject, markRaw, ref, shallowReactive, ssrContextKey } from 'vue'
import { createTemplateOutlet, createTemplateState, isBrowser } from 'vue-use-template'
import { vfmSymbol } from './injectionSymbols'

/** What modals and containers register while one server request renders. */
export interface VfmRequest {
  containers: symbol[]
  openedModals: ComputedRef<ModalExposed>[]
  openedModalOverlays: ComputedRef<ModalExposed>[]
}

export interface VfmInternal extends Vfm {
  _templates: TemplateState
  _TemplateOutlet: Component
  _containers: Ref<symbol[]>
  _requests: WeakMap<object, VfmRequest>
}

/**
 * Nothing unmounts during a server render, so what it registers is kept per request: one vfm
 * can serve every request, like a modals provider made at module level. Undefined in the browser.
 */
export function useVfmRequest(vfm: VfmInternal): VfmRequest | undefined {
  const ssrContext = inject(ssrContextKey, null)
  if (!ssrContext)
    return
  let request = vfm._requests.get(ssrContext)
  if (!request) {
    request = { containers: [], openedModals: [], openedModalOverlays: [] }
    vfm._requests.set(ssrContext, request)
  }
  return request
}

const requestStacks = new WeakMap<object, ModalStack>()

/** One order for all the modals of a request, whichever vfm they belong to, as the page has it. Undefined in the browser. */
export function useRequestStack(): ModalStack | undefined {
  const ssrContext = inject(ssrContextKey, null)
  if (!ssrContext)
    return
  const stack = requestStacks.get(ssrContext) ?? createStack()
  requestStacks.set(ssrContext, stack)
  return stack
}

/** The vfm created last, for code that runs outside a component. On `globalThis` for the same reason as the symbol. */
const active = globalThis as { [vfmSymbol]?: Vfm }

export function resolveVfm(): Vfm | undefined {
  const injected = hasInjectionContext() ? inject(vfmSymbol, undefined) : undefined
  /** On a server it would hand one request the vfm of another. */
  return injected ?? (isBrowser() ? active[vfmSymbol] : undefined)
}

export function missingVfmError() {
  return new Error(
    '[Vue Final Modal]: no active Vfm. Did you forget to install vfm?\n'
    + '\tconst vfm = createVfm()\n'
    + '\tapp.use(vfm)',
  )
}

export function createVfm(): Vfm {
  const vfm = createVfmInstance()
  active[vfmSymbol] = vfm
  return vfm
}

export function createVfmInstance(): VfmInternal {
  if (typeof document !== 'undefined')
    trackPresses()
  const modals = shallowReactive<ComputedRef<ModalExposed>[]>([])
  const openedModals = shallowReactive<ComputedRef<ModalExposed>[]>([])
  const openedModalOverlays = shallowReactive<ComputedRef<ModalExposed>[]>([])
  const templates = createTemplateState()

  const vfm: VfmInternal = markRaw({
    install(app: App) {
      app.provide(vfmSymbol, vfm)
      app.config.globalProperties.$vfm = vfm
    },
    modals,
    openedModals,
    openedModalOverlays,
    get: modalId => modalId === undefined ? undefined : modals.find(modal => modal.value.modalId.value === modalId),
    toggle: ((modalId: ModalId, show?: boolean) => vfm.get(modalId)?.value.toggle(show)) as VfmToggle,
    open: modalId => vfm.toggle(modalId, true),
    close: modalId => vfm.toggle(modalId, false),
    closeAll: () => Promise.allSettled(openedModals.map(modal => modal.value.toggle(false))),
    _templates: templates,
    _TemplateOutlet: createTemplateOutlet(templates),
    _containers: ref<symbol[]>([]),
    _requests: new WeakMap(),
  })

  return vfm
}
