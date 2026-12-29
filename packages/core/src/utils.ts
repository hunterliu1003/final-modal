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

/** Opening a modal from code waits for a container, which may still mount, so this can only tell. */
export function warnWithoutContainer(hasContainer: () => boolean) {
  setTimeout(() => {
    if (!hasContainer())
      console.warn('[Final Modal] A modal was opened from code, but no ModalsContainer renders it.')
  }, 1000)
}

/** Calls `callback` once whatever the last state change renders is in the DOM. */
export type AfterRender = (callback: () => void) => void
