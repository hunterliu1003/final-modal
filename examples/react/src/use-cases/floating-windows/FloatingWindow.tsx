import type { ModalLifecycleProps } from '@final-modal/react'
import type { CSSProperties, ReactNode } from 'react'
import type { Place } from './floating-window'
import { FinalModal } from '@final-modal/react'
import { useState } from 'react'
import { flushSync } from 'react-dom'
import { WindowFrame } from './WindowFrame'
import './floating-window.css'

interface FloatingWindowProps extends ModalLifecycleProps {
  title: string
  /** Where it opens first: `100cqw` and `100cqh` are the right and the bottom of the screen. */
  start: Place
  min: { width: string, height: string }
  children: ReactNode
}

/** Where it was moved to is in here, not in the modal, and stays while that is closed. */
export function FloatingWindow({ title, start, min, children, ...props }: FloatingWindowProps) {
  const [place, setPlace] = useState(start)
  const [level, setLevel] = useState(0)

  function change(part: Partial<Place>) {
    /** React renders a move of the pointer after the next frame, and the window would trail behind. */
    flushSync(() => setPlace(place => ({ ...place, ...part })))
  }

  return (
    <FinalModal
      {...props}
      className="window"
      contentClassName="window__content"
      contentStyle={{
        '--left': place.left,
        '--top': place.top,
        '--width': place.width,
        '--height': place.height,
        '--min-width': min.width,
        '--min-height': min.height,
      } as CSSProperties}
      contentTransition="window"
      zIndexFn={() => 100 + level}
      background="interactive"
      focusTrap={false}
      lockScroll={false}
      hideOverlay
      aria-label={title}
    >
      <WindowFrame title={title} onPlaceChange={change} onLevelChange={setLevel}>{children}</WindowFrame>
    </FinalModal>
  )
}
