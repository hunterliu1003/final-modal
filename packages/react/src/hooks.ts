import type { AfterRender } from '@final-modal/core'
import type { ForwardedRef } from 'react'
import { useCallback, useEffect, useInsertionEffect, useLayoutEffect, useReducer, useRef, useState, useSyncExternalStore } from 'react'

export const isServer = typeof document === 'undefined'

/** React 18 warns about layout effects during a server render, where no effect runs anyway. */
export const useIsomorphicLayoutEffect = isServer ? useEffect : useLayoutEffect

/** Preact has no insertion effects: what it calls one runs after the layout effects of the children, which would still see the previous value. */
const useWrite = useInsertionEffect === useLayoutEffect ? (write: () => void) => write() : useInsertionEffect

/** The value of the latest render, for callbacks that live longer than one. */
export function useLatest<T>(value: T) {
  const latest = useRef(value)
  useWrite(() => {
    latest.current = value
  })
  return latest
}

/** Asks for a render and calls back once it is in the DOM, before the browser paints it. */
export function useAfterRender(): AfterRender {
  const [renders, render] = useReducer((count: number) => count + 1, 0)
  const done = useRef(renders)
  const [queue] = useState<(() => void)[]>(() => [])
  useIsomorphicLayoutEffect(() => {
    /** React in development runs an effect twice without a render in between. */
    if (done.current === renders)
      return
    done.current = renders
    queue.splice(0).forEach(callback => callback())
  })
  return useCallback((callback) => {
    queue.push(callback)
    render()
  }, [queue])
}

interface Source<T> {
  get: () => T
  subscribe: (listener: () => void) => () => void
}

export function useSource<T>({ get, subscribe }: Source<T>, getInitial = get): T {
  return useSyncExternalStore(subscribe, get, getInitial)
}

const nothingToSubscribe = () => () => {}

/** True on a server and while the client takes its HTML over, false from the first render of anything mounted later. */
export function useHydrating() {
  return useSyncExternalStore(nothingToSubscribe, () => false, () => true)
}

/**
 * Mounts something that must not be mounted twice. React in development runs every effect a second time right after it cleaned
 * up the first, so `unmount` waits a moment to see whether it does.
 */
export function useMount(mount: () => void, unmount: () => void) {
  const latest = useLatest({ mount, unmount })
  const [state] = useState({ attached: false, mounted: false })
  useIsomorphicLayoutEffect(() => {
    state.attached = true
    if (!state.mounted) {
      state.mounted = true
      latest.current.mount()
    }
    return () => {
      state.attached = false
      queueMicrotask(() => {
        if (state.attached || !state.mounted)
          return
        state.mounted = false
        latest.current.unmount()
      })
    }
  }, [latest, state])
}

/** Hands the element to the component and to the ref of its user. */
export function useMergedRef<T>(own: (element: T | null) => void, ref: ForwardedRef<T>) {
  const cleanup = useRef<void | (() => void)>(undefined)
  return useCallback((element: T | null) => {
    own(element)
    if (typeof ref !== 'function') {
      if (ref)
        ref.current = element
    }
    else if (!element && cleanup.current) {
      cleanup.current()
      cleanup.current = undefined
    }
    else {
      cleanup.current = ref(element)
    }
  }, [own, ref])
}

export function classNames(...names: (string | undefined)[]) {
  return names.filter(Boolean).join(' ')
}
