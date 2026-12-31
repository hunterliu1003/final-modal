import type { FinalModalProps, ModalLifecycleProps, TransitionHook } from '@final-modal/react'
import type { ReactNode } from 'react'
import type { SheetPosition, SheetStop } from './sheet'
import { FinalModal } from '@final-modal/react'
import { useRef, useState } from 'react'
import { SheetFrame } from './SheetFrame'
import './snap-sheet.css'

interface SnapSheetProps extends ModalLifecycleProps, Pick<FinalModalProps, 'aria-label' | 'escToClose' | 'onKeyDown'> {
  /** From the lowest to the highest one. */
  stops: SheetStop[]
  /** The place of the current stop in `stops`. */
  stop: number
  onStopChange: (stop: number) => void
  /** In every frame in which it moves. */
  onMove: (position: SheetPosition) => void
  header: ReactNode
  children: ReactNode
}

/** Keeps the Tab key inside. A drag to the top moves no focus, and the page decides where it goes after closing. */
const trap = { initialFocus: false, returnFocusOnDeactivate: false } as const

export function SnapSheet({ stops, stop, onStopChange, onMove, header, children, ...props }: SnapSheetProps) {
  /** The sheet takes over from the page while it is all the way up, unless there is room beside it. */
  const [covers, setCovers] = useState(false)

  /** The sheet moves by script, and the modal waits until it is at its stop, or off the screen. */
  const arrived = useRef(() => {})
  const wait: TransitionHook = (_, done) => {
    arrived.current = done
  }

  function go(next: number) {
    onStopChange(Math.min(Math.max(next, 0), stops.length - 1))
  }

  return (
    <FinalModal
      {...props}
      contentClassName="sheet__panel"
      contentTransition={{ onEnter: wait, onLeave: wait }}
      background={covers ? 'non-interactive' : 'interactive'}
      clickToClose={false}
      focusTrap={covers && trap}
      lockScroll={false}
      hideOverlay
      onClickOutside={() => go(stop - 1)}
    >
      <SheetFrame
        stops={stops}
        stop={stop}
        onStopChange={go}
        onMove={(position) => {
          setCovers(position.cover >= 1)
          onMove(position)
        }}
        onArrive={() => arrived.current()}
        header={header}
      >
        {children}
      </SheetFrame>
    </FinalModal>
  )
}
