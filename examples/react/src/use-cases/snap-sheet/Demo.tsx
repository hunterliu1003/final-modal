import type { Artwork } from '../../art'
import type { SheetPosition } from './sheet'
import { useRef, useState, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { collection, describe, focusOn, stops } from './demo'
import { FloorPlan } from './FloorPlan'
import { SnapSheet } from './SnapSheet'
import { WorkDetails } from './WorkDetails'
import { WorkList } from './WorkList'
import './demo.css'

const watchNothing = () => () => {}

export default function Demo() {
  const page = useRef<HTMLElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)

  const [open, setOpen] = useState(true)
  /** Beside the plan, on a wide screen, there is room for more of the sheet. Only at the start: later the sheet stays where it is. */
  const [getFirstStop] = useState(() => {
    let stop: number | undefined
    return () => stop ??= window.matchMedia('(min-width: 48rem)').matches ? 1 : 0
  })
  /** A server does not know how wide the screen is. */
  const firstStop = useSyncExternalStore(watchNothing, getFirstStop, () => 0)
  const [stop = firstStop, setStop] = useState<number>()
  /** On a phone the highest stop leaves nothing of the plan to use. */
  const [covered, setCovered] = useState(false)

  const [room, setRoom] = useState<string>()
  const [work, setWork] = useState<Artwork>()
  const header = describe(room, work)

  function onMove({ height, cover }: SheetPosition) {
    page.current!.style.setProperty('--sheet', `${height}px`)
    page.current!.style.setProperty('--cover', `${cover}`)
    setCovered(cover >= 1)
  }

  /** The focus goes along with what the sheet shows, unless it is on the plan. */
  function change(update: () => void) {
    flushSync(update)
    if (page.current!.contains(document.activeElement))
      return
    /** Of the work that it showed before. */
    const row = work && document.getElementById(`work-${work.slug}`)
    if (opener.current)
      focusOn(opener.current)
    else if (row)
      focusOn(row)
    else if (document.activeElement === document.body)
      focusOn(heading.current!)
  }

  /** Next to as much of the plan as it needs. */
  function showSheet() {
    setOpen(true)
    setStop(1)
  }

  function showRoom(name: string) {
    change(() => {
      setRoom(name === room && !work ? undefined : name)
      setWork(undefined)
      showSheet()
    })
  }

  function showWork(next: Artwork) {
    change(() => {
      setWork(next)
      /** The list to go back to has it, too. */
      if (room)
        setRoom(next.room)
      if (!open || covered || stop === 0)
        showSheet()
    })
  }

  function back() {
    change(() => {
      if (work)
        setWork(undefined)
      else if (room)
        setRoom(undefined)
      else
        setOpen(false)
    })
  }

  return (
    <div className="museum">
      <main ref={page} className="museum__page" inert={open && covered} onKeyDown={event => event.key === 'Escape' && open && back()}>
        <header className="museum__bar">
          <span className="museum__name">Atrium</span>
          <h1>Ground floor</h1>
        </header>
        <FloorPlan room={work?.room ?? room} work={work} onChooseRoom={showRoom} onChooseWork={showWork} />
        {!open && (
          <button ref={opener} type="button" className="button button--primary museum__open" onClick={() => change(showSheet)}>
            <i className="icon icon--list" />
            Show the works
          </button>
        )}
      </main>

      <SnapSheet
        open={open}
        onOpenChange={next => change(() => setOpen(next))}
        stops={stops}
        stop={stop}
        onStopChange={setStop}
        onMove={onMove}
        aria-label="Works"
        escToClose={false}
        onKeyDown={event => event.key === 'Escape' && back()}
        header={(
          <div className="works__header">
            <div aria-live="polite">
              <h2 ref={heading} tabIndex={-1} className={work && 'work-title'}>{header.title}</h2>
              <p className="muted">{header.line}</p>
            </div>
            <button type="button" className="icon-button" aria-label={header.back} onClick={back}>
              <i className="icon icon--x" />
            </button>
          </div>
        )}
      >
        {work
          ? <WorkDetails key={work.slug} work={work} />
          : <WorkList groups={collection.filter(group => !room || group.room === room)} onChoose={showWork} />}
      </SnapSheet>
    </div>
  )
}
