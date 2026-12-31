import type { FocusEvent, KeyboardEvent, ReactNode } from 'react'
import type { SheetPosition, SheetStop } from './sheet'
import { useModalContext } from '@final-modal/react'
import { useEffectEvent, useLayoutEffect, useRef } from 'react'
import { createSheet } from './sheet'

interface SheetFrameProps {
  stops: SheetStop[]
  stop: number
  /** Takes any number, and ends at the first or the last stop. */
  onStopChange: (stop: number) => void
  onMove: (position: SheetPosition) => void
  /** It is at its stop, or off the screen. */
  onArrive: () => void
  header: ReactNode
  children: ReactNode
}

const steps: Record<string, number> = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, Home: -Infinity, End: Infinity }

/** On the page for as long as the sheet is, and so is what its effects do. */
export function SheetFrame({ stops, stop, onStopChange, onMove, onArrive, header, children }: SheetFrameProps) {
  const { close, status } = useModalContext()
  const top = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const sheet = useRef<ReturnType<typeof createSheet>>(null)

  const getStops = useEffectEvent(() => stops)
  const move = useEffectEvent(onMove)
  const settle = useEffectEvent(onStopChange)
  const dismiss = useEffectEvent(close)
  useLayoutEffect(() => {
    sheet.current = createSheet({
      panel: top.current!.parentElement!,
      header: top.current!,
      list: list.current!,
      stops: getStops(),
      move,
      settle,
      close: dismiss,
    })
    return () => sheet.current!.destroy()
  }, [])

  const enter = useEffectEvent(() => sheet.current!.open(stop, onArrive))
  const leave = useEffectEvent(() => sheet.current!.close(onArrive))
  const leaving = status === 'closing'
  useLayoutEffect(() => leaving ? leave() : enter(), [leaving])

  useLayoutEffect(() => sheet.current!.moveTo(stop), [stop])

  function onKeyDown(event: KeyboardEvent) {
    const step = steps[event.key]
    if (!step || event.altKey || event.ctrlKey || event.metaKey)
      return
    event.preventDefault()
    onStopChange(stop + step)
  }

  /** What the keyboard has reached has to show. */
  function onFocus({ target }: FocusEvent) {
    if (target.matches(':focus-visible'))
      onStopChange(Math.max(stop, 1))
  }

  return (
    <>
      <div ref={top} className="sheet__header">
        <button
          type="button"
          className="sheet__handle"
          role="slider"
          aria-label="Height"
          aria-orientation="vertical"
          aria-valuemin={0}
          aria-valuemax={stops.length - 1}
          aria-valuenow={stop}
          aria-valuetext={stops[stop]!.label}
          onClick={() => onStopChange((stop + 1) % stops.length)}
          onKeyDown={onKeyDown}
        />
        {header}
      </div>
      <div ref={list} className="sheet__list" tabIndex={0} onFocus={onFocus}>{children}</div>
    </>
  )
}
