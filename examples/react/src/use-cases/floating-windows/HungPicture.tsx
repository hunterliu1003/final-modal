import type { CSSProperties, KeyboardEvent, RefObject } from 'react'
import type { Drag } from '../../lib/drag'
import type { HungWork } from './demo'
import { useEffect, useEffectEvent, useRef } from 'react'
import { flushSync } from 'react-dom'
import { artImage, artwork } from '../../art'
import { arrowStep } from '../../lib/arrow-step'
import { onDrag } from '../../lib/drag'
import { heightNear, onWall, scaleOf, showWork } from './demo'

interface HungPictureProps {
  work: HungWork
  selected: boolean
  wall: RefObject<HTMLDivElement | null>
  onSelect: () => void
  /** It is `held` as long as it is dragged. */
  onMove: (work: HungWork, held?: boolean) => void
}

export function HungPicture({ work, selected, wall, onSelect, onMove }: HungPictureProps) {
  const button = useRef<HTMLButtonElement>(null)
  /** Where it hung before it was dragged. */
  const from = useRef(work)

  const start = useEffectEvent(({ event }: Drag) => {
    /** A finger scrolls the wall, until it has selected a work. */
    if (event.pointerType === 'touch' && !selected)
      return false
    from.current = work
  })
  const move = useEffectEvent(({ x, y }: Drag) => {
    const scale = scaleOf(wall.current!)
    const next = onWall(work, from.current.x + x / scale, heightNear(from.current.y, from.current.y - y / scale))
    /** React renders a move of the pointer after the next frame, and the picture would trail behind. */
    flushSync(() => onMove(next, true))
  })
  const end = useEffectEvent(() => onMove(onWall(work, Math.round(work.x), Math.round(work.y))))
  useEffect(() => onDrag(button.current!, { start, move, end }), [])

  function onKeyDown(event: KeyboardEvent) {
    const step = arrowStep(event.nativeEvent, 1)
    if (!step)
      return
    event.preventDefault()
    const next = onWall(work, work.x + step.x, work.y - step.y)
    onMove(next)
    showWork(wall.current!, next)
  }

  return (
    <li
      className="plan__work"
      style={{ '--x': work.x, '--y': work.y, '--w': work.width, '--h': work.height, '--mat': work.mat } as CSSProperties}
    >
      {/** Without a tabindex, Safari gives a button that is clicked no focus. The arrow keys need it. */}
      <button ref={button} type="button" tabIndex={0} aria-pressed={selected} aria-describedby="hint" onClick={onSelect} onKeyDown={onKeyDown}>
        <img src={artImage(work.slug)} alt={artwork(work.slug).title} />
      </button>
    </li>
  )
}
