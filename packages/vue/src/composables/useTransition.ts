import type { LayerReport } from '@final-modal/core'
import type { TransitionProps } from 'vue'
import type { VfmTransition } from '~/types'

/** What `<Transition>` tells core about the layer it runs. */
export function layerListeners({ enterStarted, enterEnded, leaveStarted, leaveEnded }: LayerReport) {
  return {
    beforeEnter: enterStarted,
    afterEnter: enterEnded,
    enterCancelled: enterEnded,
    beforeLeave: leaveStarted,
    afterLeave: leaveEnded,
  }
}

/** `persisted`: the directive of the layer starts each enter and leave. Without it, mounting the layer starts one more, also while it is hidden. */
export function mergeTransition(transition: VfmTransition | TransitionProps | undefined, appear: boolean): TransitionProps {
  const props = { appear, persisted: true }
  return typeof transition === 'string' ? { ...props, name: transition } : { ...props, ...transition }
}
