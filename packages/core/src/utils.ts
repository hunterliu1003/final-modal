export function noop() {}

export interface Pending<R> {
  promise: Promise<R>
  resolve: (result: R) => void
}

export function createPending<R>(): Pending<R> {
  let resolve: (result: R) => void = noop
  const promise = new Promise<R>(settle => resolve = settle)
  return { promise, resolve }
}

export function clamp(val: number, min: number, max: number) {
  return val > max ? max : val < min ? min : val
}

export function moveToLast<T>(list: T[], item: T) {
  removeFrom(list, item)
  list.push(item)
}

export function removeFrom<T>(list: T[], item: T) {
  const index = list.indexOf(item)
  if (index !== -1)
    list.splice(index, 1)
}

/** Calls `callback` once whatever the last state change renders is in the DOM. */
export type AfterRender = (callback: () => void) => void

/** What `finished` of an animation gives when that is cancelled, as by the transition that overtakes it. */
export function ignoreAbort(error: unknown) {
  if ((error as Error | undefined)?.name !== 'AbortError')
    throw error
}
