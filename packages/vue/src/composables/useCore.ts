import type { AfterRender, LifecycleEvents } from '@final-modal/core'
import type { ComponentInternalInstance, Ref, ShallowRef, SuspenseBoundary } from 'vue'
import type { ModalComponentEmits } from '~/types'
import { getCurrentInstance, nextTick, onActivated, onBeforeUnmount, onDeactivated, onMounted, queuePostFlushCb, ref, shallowRef } from 'vue'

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

/** Before what the app waits for with `nextTick()`, such as to focus a field of the dialog. */
export const withRender: AfterRender = callback => queuePostFlushCb(callback)

interface Mount {
  mount: (rendered?: boolean) => void
  suspend: () => void
  unmount: () => void
}

/** Mounts something from core, and suspends it while its page is hidden. Tells whether it is, also while it waits to mount. */
export function useMount({ mount, suspend, unmount }: Mount, wait = false): Readonly<Ref<boolean>> {
  const instance = getCurrentInstance()!
  /** Hydration points the vnode at the server-rendered node, still in the page, before setup; a vnode mounted again on the client still points at its old, detached node. */
  const rendered = !!instance.vnode.el?.isConnected
  const hidden = ref(wait || (!rendered && isHidden(instance)))
  /** Vue also activates what it removes in the same tick. */
  let removed = false

  function show() {
    hidden.value = false
    mount()
  }

  if (!hidden.value)
    mount(rendered)
  onMounted(() => {
    if (hidden.value && !isHidden(instance))
      show()
  })
  onActivated(() => removed || show())
  onDeactivated(() => {
    hidden.value = true
    suspend()
  })
  onBeforeUnmount(() => {
    removed = true
    unmount()
  })
  return hidden
}

/** `<Suspense>` still waits for something in its page, or `<KeepAlive>` keeps that for later. */
function isHidden({ suspense, parent }: ComponentInternalInstance & { suspense?: SuspenseBoundary | null }) {
  let kept = parent
  while (kept && !kept.isDeactivated)
    kept = kept.parent
  return !!kept || !!suspense?.pendingBranch
}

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
