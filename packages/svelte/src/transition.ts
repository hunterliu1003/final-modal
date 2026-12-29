import type { ModalTransition } from '@final-modal/core'
import type { TransitionConfig } from 'svelte/transition'
import { untrack } from 'svelte'

/** A function such as `fade` of `svelte/transition`, or one of your own. */
export type SvelteTransition = (node: HTMLElement, params: any, options: { direction: 'in' | 'out' }) => TransitionConfig | (() => TransitionConfig)

interface Run {
  node: HTMLElement
  config: TransitionConfig
  /** From 0, away, to 1, there. */
  progress: () => number
  cancel: () => void
}

/** Lets core run the functions of Svelte as well: the `transition:` directive cannot be left out, and nor can it show a modal that stays mounted. */
export function readTransition(get: () => ModalTransition | SvelteTransition | undefined) {
  let current: Run | undefined

  async function play(transition: SvelteTransition, node: HTMLElement, target: 0 | 1, done: () => void) {
    /** One that turns around goes on from where it is. */
    const previous = current?.node === node ? current : undefined
    let config = previous?.config ?? transition(node, {}, { direction: target ? 'in' : 'out' })
    if (typeof config === 'function') {
      /** `crossfade` looks for its counterpart then. */
      await undefined
      config = config()
    }
    const run = animate(node, config, previous?.progress() ?? 1 - target, target, previous ? 0 : config.delay)
    previous?.cancel()
    current = run
    await run.finished
    if (current === run)
      done()
  }

  function clear() {
    current?.cancel()
    current = undefined
  }

  return (): ModalTransition | undefined => {
    const transition = untrack(get)
    if (typeof transition !== 'function')
      return transition
    return {
      onEnter: (node, done) => void play(transition, node, 1, done),
      onAfterEnter: clear,
      onLeave: (node, done) => void play(transition, node, 0, done),
      onAfterLeave: clear,
    }
  }
}

function animate(node: HTMLElement, config: TransitionConfig, from: number, target: 0 | 1, delay = 0): Run & { finished: Promise<unknown> } {
  const { duration = 0, easing = t => t, css, tick } = config
  const length = duration * Math.abs(target - from)
  const at = (part: number) => from + (target - from) * easing(part)
  const steps = Math.max(Math.ceil(length / (1000 / 60)), 1)
  const frames = css ? Array.from({ length: steps + 1 }, (_, step) => toKeyframe(css(at(step / steps), 1 - at(step / steps)))) : []
  const animation = node.animate(frames, { duration: length, delay, fill: 'both' })
  const progress = () => at(length ? Math.min(Math.max((Number(animation.currentTime) - delay) / length, 0), 1) : 1)

  function follow() {
    if (animation.playState !== 'running')
      return
    const t = progress()
    tick!(t, 1 - t)
    requestAnimationFrame(follow)
  }
  if (tick) {
    tick(from, 1 - from)
    requestAnimationFrame(follow)
  }

  return { node, config, progress, cancel: () => animation.cancel(), finished: animation.finished.then(() => tick?.(target, 1 - target), () => {}) }
}

function toKeyframe(css: string): Keyframe {
  return Object.fromEntries(css.split(';').map(part => part.split(':')).filter(([, value]) => value).map(([name, value]) => {
    const property = name.trim()
    return [property.startsWith('--') ? property : property.replace(/-(\w)/g, (_, letter) => letter.toUpperCase()), value.trim()]
  }))
}
