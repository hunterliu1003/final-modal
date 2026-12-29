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

export function mergeTransition(transition: VfmTransition | TransitionProps | undefined, appear: boolean): TransitionProps {
  if (typeof transition === 'string')
    return { name: transition, appear }
  return { appear, ...transition }
}
