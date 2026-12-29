import type { LayerReport } from '@final-modal/core'
import type { TransitionProps } from 'vue'
import type { VfmTransition } from '~/types'
import { whenEnded } from '@final-modal/core'
import { nextTick } from 'vue'

/**
 * What `<Transition>` tells core about the layer it runs. Core ends each enter and leave: Vue goes on waiting for the end of one
 * that was cancelled, and then ends the next one with it, or never.
 */
export function layerListeners({ enterStarted, enterEnded, leaveStarted, leaveEnded }: LayerReport, transition: () => TransitionProps) {
  let run = 0

  const end = (phase: 'enter' | 'leave') => (el: Element, done: () => void) => {
    const current = ++run
    const { css, duration, type, onEnter, onLeave } = transition()
    /** A hook of the user that takes `done` calls it. */
    if ([phase === 'enter' ? onEnter : onLeave].flat().some(hook => hook && hook.length > 1))
      return
    if (css === false || document.visibilityState === 'hidden') {
      done()
      return
    }
    const ifCurrent = (callback: () => void) => () => {
      if (current === run)
        callback()
    }
    /** Two frames later Vue puts the classes on that start the transition, and asks for those frames right after this. */
    void nextTick(() => requestAnimationFrame(() => requestAnimationFrame(ifCurrent(() =>
      whenEnded(el as HTMLElement, typeof duration === 'object' ? duration[phase] : duration, ifCurrent(done), type)))))
  }

  return {
    beforeEnter: enterStarted,
    enter: end('enter'),
    afterEnter: enterEnded,
    enterCancelled: enterEnded,
    beforeLeave: leaveStarted,
    leave: end('leave'),
    afterLeave: leaveEnded,
  }
}

/** `persisted`: the directive of the layer starts each enter and leave. Without it, mounting the layer starts one more, also while it is hidden. */
export function mergeTransition(transition: VfmTransition | TransitionProps | undefined, appear: boolean): TransitionProps {
  const props = { appear, persisted: true }
  return typeof transition === 'string' ? { ...props, name: transition } : { ...props, ...transition }
}
