/** A state object that is replaced on every change, the way each framework's external store binding expects it. */
export interface Store<T extends object> {
  get: () => Readonly<T>
  set: (patch: Partial<T>) => void
  subscribe: (listener: () => void) => () => void
}

export function createStore<T extends object>(initial: T): Store<T> {
  let state = initial
  const listeners = new Set<() => void>()

  return {
    get: () => state,
    set(patch) {
      if ((Object.keys(patch) as (keyof T)[]).every(key => Object.is(state[key], patch[key])))
        return
      state = { ...state, ...patch }
      listeners.forEach(listener => listener())
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}
