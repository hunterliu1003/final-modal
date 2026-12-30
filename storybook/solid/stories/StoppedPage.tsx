import type { StoppableEvent } from '@final-modal/solid'
import type { ModalPageProps } from './ModalPage'
import { createSignal } from 'solid-js'
import { refused } from '../../shared/texts'
import { ModalPage } from './ModalPage'

export function StoppedPage(props: ModalPageProps) {
  /** It opens at once the first time. */
  const [left, setLeft] = createSignal(0)

  const refuse = (name: 'onBeforeOpen' | 'onBeforeClose') => (event: StoppableEvent) => {
    if (left() > 0)
      event.stop()
    setLeft(left() > 0 ? left() - 1 : 3)
    props[name]?.(event)
  }

  return <ModalPage {...props} status={refused(left())} onBeforeOpen={refuse('onBeforeOpen')} onBeforeClose={refuse('onBeforeClose')} />
}
