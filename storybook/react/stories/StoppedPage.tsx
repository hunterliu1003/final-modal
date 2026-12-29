import type { StoppableEvent } from '@final-modal/react'
import type { ModalPageProps } from './ModalPage'
import { useState } from 'react'
import { refused } from '../../shared/texts'
import { ModalPage } from './ModalPage'

export function StoppedPage({ onBeforeOpen, onBeforeClose, ...props }: ModalPageProps) {
  /** It opens at once the first time. */
  const [left, setLeft] = useState(0)

  const refuse = (tell: typeof onBeforeOpen) => (event: StoppableEvent) => {
    if (left > 0)
      event.stop()
    setLeft(left > 0 ? left - 1 : 3)
    tell?.(event)
  }

  return <ModalPage {...props} status={refused(left)} onBeforeOpen={refuse(onBeforeOpen)} onBeforeClose={refuse(onBeforeClose)} />
}
