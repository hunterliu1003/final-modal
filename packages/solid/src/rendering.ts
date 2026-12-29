import type { AfterRender } from '@final-modal/core'
import type { Accessor } from 'solid-js'
import { createEffect, createMemo, createRenderEffect, createSignal, getOwner, onCleanup, onFlush, runWithOwner } from 'solid-js'

interface Source<T> {
  get: () => T
  subscribe: (listener: () => void) => () => void
}

/**
 * Runs it in an update of its own. The one that is running may wait for something that loads, such as the next page, and an
 * error in an effect, also one of a listener of the user, would end every update of the page.
 */
export function inOwnUpdate(run: () => void) {
  runWithOwner(null, () => onFlush(run))
}

/** Something of core as a signal, which has the `initial` value until core tells of a change. */
export function createSource<T>({ get, subscribe }: Source<T>, initial = get): Accessor<T> {
  const [value, setValue] = createSignal(() => initial())
  const stop = subscribe(() => inOwnUpdate(() => setValue(get)))
  if (getOwner())
    onCleanup(stop)
  return value
}

/** `afterRender` for something from core, and its state as a signal. Both are written together: Solid can hold an update back until what it renders has loaded. */
export function createRendering() {
  const queue: (() => void)[] = []
  let asked = 0
  let done = 0
  let planned = false
  let write: () => void

  function render() {
    if (planned)
      return
    planned = true
    inOwnUpdate(() => {
      planned = false
      write()
    })
  }

  const afterRender: AfterRender = (callback) => {
    queue.push(callback)
    asked++
    render()
  }

  function follow<T>({ get, subscribe }: Source<T>, initial = get): Accessor<T> {
    const [state, setState] = createSignal(() => initial())
    const [due, setDue] = createSignal(0)
    write = () => {
      setState(get)
      setDue(asked)
    }
    onCleanup(subscribe(render))
    createEffect(() => [due(), state()] as const, ([due]) => {
      queue.splice(0, due - done).forEach(inOwnUpdate)
      done = due
    })
    return state
  }

  return { afterRender, follow }
}

interface Connected {
  mount: () => void
  sync: () => void
  unmount: () => void
}

/**
 * Hands the props to core as they were rendered last, and tells it of each change. One that still loads holds the modal back,
 * as it would an element with that attribute: nothing can wait where core itself would read them.
 */
export function connect<Props extends object>(props: Props, names: readonly (keyof Props)[], given: Props, { mount, sync, unmount }: Connected) {
  let mounted = false
  let gone = false
  createRenderEffect(() => names.map(name => props[name]), (values) => {
    names.forEach((name, i) => {
      given[name] = values[i]!
    })
    inOwnUpdate(() => {
      if (gone)
        return
      sync()
      if (!mounted)
        mount()
      mounted = true
    })
  }, { schedule: true })
  onCleanup(() => {
    gone = true
    unmount()
  })
}

interface Suspendable {
  mount: () => void
  suspend: () => void
}

/**
 * Tells while it is shown when its place leaves the page and is back: a `<Loading on>` that shows its fallback again takes
 * out what stands in it, without telling the components inside. None of their effects run until it is back.
 */
export function watchPlace(place: () => Node | undefined, shown: () => boolean, { mount, suspend }: Suspendable) {
  let away = false
  createEffect(createMemo(() => shown() ? place() : undefined), (node) => {
    function check() {
      if (away === !(node?.isConnected ?? true))
        return
      away = !away
      away ? suspend() : mount()
    }
    if (away)
      inOwnUpdate(check)
    if (!node?.isConnected)
      return
    const observer = new MutationObserver(check)
    for (const root of [document, node.getRootNode()])
      observer.observe(root, { childList: true, subtree: true })
    return () => observer.disconnect()
  })
}
