import type { ReactNode } from 'react'
import type { Place } from './floating-window'
import { useModalContext } from '@final-modal/react'
import { useEffectEvent, useId, useLayoutEffect, useRef } from 'react'
import { makeFloating } from './floating-window'

interface WindowFrameProps {
  title: string
  onPlaceChange: (place: Partial<Place>) => void
  /** How many windows are behind it now. */
  onLevelChange: (level: number) => void
  children: ReactNode
}

/** On the page for as long as the window is, and so is what its effects do. */
export function WindowFrame({ title, onPlaceChange, onLevelChange, children }: WindowFrameProps) {
  const { close, status } = useModalContext()
  const hint = useId()
  const bar = useRef<HTMLButtonElement>(null)
  const corner = useRef<HTMLButtonElement>(null)

  const change = useEffectEvent(onPlaceChange)
  const level = useEffectEvent(onLevelChange)
  useLayoutEffect(() => makeFloating(bar.current!, corner.current!, { change, level }), [])

  /** Without a focus trap, the modal leaves the focus alone. */
  const leaving = status === 'closing'
  useLayoutEffect(() => {
    if (leaving)
      return
    const opener = document.activeElement
    const content = bar.current!.parentElement!
    bar.current!.focus()
    return () => {
      if (opener instanceof HTMLElement && content.contains(document.activeElement))
        opener.focus()
    }
  }, [leaving])

  return (
    <>
      {/** Without a tabindex, Safari gives a button that is pressed no focus. The arrow keys need it. */}
      <button ref={bar} type="button" tabIndex={0} className="window__bar" aria-label={`Move ${title}`} aria-describedby={hint}>
        {title}
      </button>
      <button type="button" className="icon-button window__close" aria-label={`Close ${title}`} onClick={close}>
        <i className="icon icon--x" />
      </button>
      <div className="window__body">{children}</div>
      <button ref={corner} type="button" tabIndex={0} className="window__corner" aria-label={`Resize ${title}`} aria-describedby={hint} />
      <span id={hint} hidden>With the arrow keys, further with Shift</span>
    </>
  )
}
