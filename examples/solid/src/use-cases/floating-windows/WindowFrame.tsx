import type { JSX } from '@solidjs/web'
import type { Place } from './floating-window'
import { useModalContext } from '@final-modal/solid'
import { createEffect, createMemo, createUniqueId, onSettled } from 'solid-js'
import { makeFloating } from './floating-window'

interface WindowFrameProps {
  title: string
  onPlaceChange: (place: Partial<Place>) => void
  /** How many windows are behind it now. */
  onLevelChange: (level: number) => void
  children: JSX.Element
}

/** On the page for as long as the window is, and so is what it sets up. */
export function WindowFrame(props: WindowFrameProps) {
  const { close, status } = useModalContext()
  const hint = createUniqueId()
  let bar!: HTMLButtonElement
  let corner!: HTMLButtonElement

  onSettled(() => makeFloating(bar, corner, {
    change: place => props.onPlaceChange(place),
    level: level => props.onLevelChange(level),
  }))

  /** Without a focus trap, the modal leaves the focus alone. */
  const leaving = createMemo(() => status() === 'closing')
  createEffect(leaving, (leaving) => {
    if (leaving)
      return
    const opener = document.activeElement
    const content = bar.parentElement!
    bar.focus()
    return () => {
      if (opener instanceof HTMLElement && content.contains(document.activeElement))
        opener.focus()
    }
  })

  return (
    <>
      {/** Without a tabindex, Safari gives a button that is pressed no focus. The arrow keys need it. */}
      <button ref={bar} type="button" tabindex="0" class="window__bar" aria-label={`Move ${props.title}`} aria-describedby={hint}>
        {props.title}
      </button>
      <button type="button" class="icon-button window__close" aria-label={`Close ${props.title}`} onClick={close}>
        <i class="icon icon--x" />
      </button>
      <div class="window__body">{props.children}</div>
      <button ref={corner} type="button" tabindex="0" class="window__corner" aria-label={`Resize ${props.title}`} aria-describedby={hint} />
      <span id={hint} hidden>With the arrow keys, further with Shift</span>
    </>
  )
}
