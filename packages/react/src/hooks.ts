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

interface Renders {
  asked: number
  done: number
  queue: (() => void)[]
  listener: (() => void) | undefined
}

/**
 * Asks for a render and calls back once it is in the DOM, before the browser paints it. Through a store, which always renders
 * at once: in a transition or a form action that closes the modal, a state change would wait until that has ended.
 */
export function useAfterRender(): AfterRender {
  const [renders] = useState<Renders>(() => ({ asked: 0, done: 0, queue: [], listener: undefined }))
  const [, render] = useReducer((count: number) => count + 1, 0)
  const subscribe = useCallback((listener: () => void) => {
    renders.listener = listener
    return () => {
      renders.listener = undefined
    }
  }, [renders])
  const getAsked = () => renders.asked
  const asked = useSyncExternalStore(subscribe, getAsked, getAsked)
  useIsomorphicLayoutEffect(() => {
    /** React in development runs an effect twice without a render in between. */
    if (renders.done === asked)
      return
    renders.done = asked
    renders.queue.splice(0).forEach(callback => callback())
  })
  return useCallback((callback) => {
    renders.queue.push(callback)
    renders.asked++
    /** React listens only once it has painted. */
    if (renders.listener)
      renders.listener()
    else
      render()
  }, [renders])
}

interface Source<T> {
  get: () => T
  subscribe: (listener: () => void) => () => void
}

export function useSource<T>({ get, subscribe }: Source<T>, getInitial = get): T {
  const listen = useCallback((listener: () => void) => {
    const stop = subscribe(listener)
    /** React 19.2 misses what changed before it listens again to a tree that was hidden. */
    listener()
    return stop
  }, [subscribe])
  return useSyncExternalStore(listen, get, getInitial)
}

const nothingToSubscribe = () => () => {}

/** True on a server and while the client takes its HTML over, false from the first render of anything mounted later. */
export function useHydrating() {
  /** Preact 10 does not ask for the server value on a server. */
  return useSyncExternalStore(nothingToSubscribe, () => isServer, () => true)
}

interface Mount {
  /** Before the browser paints. */
  mount: () => void
  /** The part of the page it is in is hidden, by an `<Activity>` or because something in it loads again. `mount` comes again. */
  suspend: () => void
  unmount: () => void
}

/**
 * React also cleans up the layout effects of what it only hides. The ones of an insertion effect it cleans up when the
 * component is gone (before 19.2 not when that goes while it is hidden), or right before it runs them again after a hot reload.
 */
export function useMount({ mount, suspend, unmount }: Mount) {
  const latest = useLatest({ mount, suspend, unmount })
  const [state] = useState({ present: false })
  useInsertionEffect(() => {
    state.present = true
    return () => {
      state.present = false
      queueMicrotask(() => state.present || latest.current.unmount())
    }
  }, [latest, state])
  useIsomorphicLayoutEffect(() => {
    latest.current.mount()
    return () => latest.current.suspend()
  }, [latest])
}

/**
 * For what belongs to a page: `leave` runs once the component is gone or an `<Activity>` hides it, not when something in it
 * loads again. In development React runs every effect a second time right after it cleaned up the first.
 */
export function useStay(enter: () => void, leave: () => void) {
  const latest = useLatest({ enter, leave })
  const [state] = useState({ present: false, entered: false })
  useIsomorphicLayoutEffect(() => {
    state.present = true
    if (state.entered)
      return
    state.entered = true
    latest.current.enter()
  }, [latest, state])
  useEffect(() => {
    state.present = true
    return () => {
      state.present = false
      queueMicrotask(() => {
        if (state.present || !state.entered)
          return
        state.entered = false
        latest.current.leave()
      })
    }
  }, [latest, state])
}

/** Hands the element to the component and to the ref of its user. */
export function useMergedRef<T>(own: (element: T | null) => void, ref: ForwardedRef<T>) {
  const cleanup = useRef<unknown>(undefined)
  return useCallback((element: T | null) => {
    own(element)
    if (typeof ref !== 'function') {
      if (ref)
        ref.current = element
    }
    /** Like React, which takes `el => node = el` for one without a cleanup. */
    else if (!element && typeof cleanup.current === 'function') {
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
