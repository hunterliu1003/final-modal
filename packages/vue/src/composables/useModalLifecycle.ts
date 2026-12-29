import type { LifecycleHooks, ModalStatus, ModalToggle } from '@final-modal/core'
import type { ComputedRef, WritableComputedRef } from 'vue'
import type { ModalComponentEmits } from '~/types'
import { createHookTransitions, createLifecycle } from '@final-modal/core'
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
import { afterRender, lifecycleEvents, useCoreState } from './useCore'

export type { LifecycleHooks as ModalLifecycleHooks }

export interface ModalLifecycle {
  /** Set it to open or close the modal from inside, after `beforeOpen` or `beforeClose` let it: `modelValue` is written back. */
  isOpen: WritableComputedRef<boolean>
  /** Reports a modal that already closed by itself, so `beforeClose` is not asked. */
  reportClosed: () => void
  /** Resolves once the modal has opened or closed, like `useVfm().toggle()`. Called while the modal is heading there, it settles with that change. */
  toggle: ModalToggle
  status: ComputedRef<ModalStatus>
}

/**
 * Wires a modal component to `modelValue` and to the events `useModal()` settles `open()` and `close()` on.
 * The hooks run once the component has mounted and rendered the new state.
 */
export function useModalLifecycle(props: { modelValue?: boolean }, emit: ModalComponentEmits, hooks: LifecycleHooks): ModalLifecycle {
  const transitions = createHookTransitions(hooks, afterRender)
  const lifecycle = createLifecycle({
    owner: () => props.modelValue,
    events: lifecycleEvents(emit),
    transitions,
  })
  const state = useCoreState(lifecycle)

  onMounted(transitions.mount)
  onBeforeUnmount(() => {
    transitions.unmount()
    lifecycle.unmount()
  })
  watch(() => props.modelValue, lifecycle.sync)
  if (props.modelValue)
    lifecycle.setOpen(true)

  return {
    isOpen: computed({ get: () => state.value.open, set: lifecycle.setOpen }),
    reportClosed: lifecycle.reportClosed,
    toggle: lifecycle.toggle,
    status: computed(() => state.value.status),
  }
}
