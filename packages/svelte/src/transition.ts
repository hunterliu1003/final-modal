import type { ModalTransition } from '@final-modal/core'
import type { TransitionConfig } from 'svelte/transition'
import { report } from './lifecycle.svelte.js'

/** A function such as `fade` of `svelte/transition`, or one of your own. */
export type SvelteTransition = (node: HTMLElement, params: any, options: Options) => TransitionConfig | ((options: Options) => TransitionConfig)

interface Options {
  direction: 'in' | 'out'
}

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
    const previous = current?.node === node ? current : undefined
    try {
      const options: Options = { direction: target ? 'in' : 'out' }
      let config = previous?.config ?? transition(node, {}, options)
      if (typeof config === 'function') {
        /** `crossfade` looks for its counterpart then. */
        await undefined
        config = config(options)
      }
      /** As in Svelte, a function that returns nothing means no transition. */
      const run = animate(node, config ?? {}, target, previous)
      previous?.cancel()
      current = run
      await run.finished
    }
    catch (error) {
      report(error)
    }
    done()
  }

  function clear() {
    current?.cancel()
    current = undefined
  }

  return (): ModalTransition | undefined => {
    const transition = get()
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

function animate(node: HTMLElement, config: TransitionConfig, target: 0 | 1, previous: Run | undefined): Run & { finished: Promise<unknown> } {
  const { duration = 0, easing = t => t, css, tick } = config
  /** One that turns around goes on from where it is. */
  const from = previous?.progress() ?? 1 - target
  const delay = previous ? 0 : config.delay ?? 0
  /** A size of zero can make it `NaN`. */
  const length = duration * Math.abs(target - from) || 0
  const at = (part: number) => from + (target - from) * easing(part)
  const steps = Math.max(Math.ceil(length / (1000 / 60)), 1)
  const frames = css ? Array.from({ length: steps + 1 }, (_, step) => toKeyframe(css(at(step / steps), 1 - at(step / steps)))) : []
  tick?.(from, 1 - from)
  const animation = node.animate(frames, { duration: length, delay, fill: 'both' })
  const progress = () => at(length ? Math.min(Math.max((Number(animation.currentTime) - delay) / length, 0), 1) : 1)

  function follow() {
    if (animation.playState !== 'running')
      return
    const t = progress()
    tick!(t, 1 - t)
    requestAnimationFrame(follow)
  }
  if (tick)
    requestAnimationFrame(follow)

  return { node, config, progress, cancel: () => animation.cancel(), finished: animation.finished.then(() => tick?.(target, 1 - target), () => {}) }
}

function toKeyframe(css: string): Keyframe {
  return Object.fromEntries(css.split(';').map(part => part.split(':')).filter(([, value]) => value).map(([name, value]) => {
    const property = name.trim()
    return [property.startsWith('--') ? property : property.replace(/-(\w)/g, (_, letter) => letter.toUpperCase()), value.trim()]
  }))
}
