import type { AfterRender, LifecycleEvents } from '@final-modal/core'
import type { ShallowRef } from 'vue'
import type { ModalComponentEmits } from '~/types'
import { nextTick, shallowRef } from 'vue'

interface CoreSource<T> {
  get: () => T
  subscribe: (listener: () => void) => () => void
}

/** The state of something from core as a ref. */
export function useCoreState<T>(source: CoreSource<T>): Readonly<ShallowRef<T>> {
  const state = shallowRef(source.get())
  source.subscribe(() => {
    state.value = source.get()
  })
  return state
}

export const afterRender: AfterRender = callback => void nextTick(callback)

/** The lifecycle of core as the events of a modal component, with the internal ones `useModal()` listens to. */
export function lifecycleEvents(emit: ModalComponentEmits): LifecycleEvents {
  return {
    openChange: open => emit('update:modelValue', open),
    beforeOpen: event => emit('beforeOpen', event),
    opened() {
      emit('opened')
      emit('_opened')
    },
    beforeClose: event => emit('beforeClose', event),
    closed() {
      emit('closed')
      emit('_closed')
    },
    stopped: opening => emit('_stopped', opening),
    statusChange: status => emit('_status', status),
  }
}
