import type { Artwork } from '../../art'
import type { SheetPosition } from './sheet'
import { useModalContext } from '@final-modal/solid'
import { createEffect, createMemo, createSignal, onSettled, Show } from 'solid-js'
import { collection, describe, focusOn, stops } from './demo'
import { FloorPlan } from './FloorPlan'
import { SnapSheet } from './SnapSheet'
import { WorkDetails } from './WorkDetails'
import { WorkList } from './WorkList'
import './demo.css'

export default function Demo() {
  let page!: HTMLElement
  let opener: HTMLButtonElement | undefined

  const [open, setOpen] = createSignal(true)
  const [stop, setStop] = createSignal(0)
  /** A server does not know how wide the screen is. */
  onSettled(() => {
    setStop(matchMedia('(min-width: 48rem)').matches ? 1 : 0)
  })
  const [position, setPosition] = createSignal<SheetPosition>({ height: 0, cover: 0 })
  /** On a phone the highest stop leaves nothing of the plan to use. */
  const covered = () => position().cover >= 1

  const [room, setRoom] = createSignal<string>()
  const [work, setWork] = createSignal<Artwork>()
  const shown = createMemo(() => describe(room(), work()))
  const groups = createMemo(() => collection.filter(group => !room() || group.room === room()))

  /** Next to as much of the plan as it needs. */
  function showSheet() {
    setOpen(true)
    setStop(1)
  }

  function showRoom(name: string) {
    setRoom(name === room() && !work() ? undefined : name)
    setWork(undefined)
    showSheet()
  }

  function showWork(next: Artwork) {
    setWork(next)
    /** The list to go back to has it, too. */
    if (room())
      setRoom(next.room)
    if (!open() || covered() || stop() === 0)
      showSheet()
  }

  function back() {
    if (work())
      setWork(undefined)
    else if (room())
      setRoom(undefined)
    else
      setOpen(false)
  }

  /** The focus goes along with what the sheet shows, unless it is on the plan. */
  function leadFocus() {
    const { status } = useModalContext()
    /** The modal follows `open` a moment later, and holds the focus until then. */
    const leaving = createMemo(() => status() === 'closing')
    let heading!: HTMLElement
    createEffect(() => ({ leaving: leaving(), room: room(), work: work() }), ({ leaving, work }, before) => {
      /** The sheet that the page begins with takes no focus. */
      if (!before && !opener)
        return
      if (page.contains(document.activeElement))
        return
      const row = before?.work && !work && document.getElementById(`work-${before.work.slug}`)
      if (leaving)
        focusOn(opener!)
      else if (row)
        focusOn(row)
      else if (document.activeElement === document.body)
        focusOn(heading)
    })
    return (element: HTMLElement) => {
      heading = element
    }
  }

  return (
    <div class="museum">
      <main
        ref={page}
        class="museum__page"
        style={{ '--sheet': `${position().height}px`, '--cover': position().cover }}
        inert={open() && covered()}
        onKeyDown={event => event.key === 'Escape' && open() && back()}
      >
        <header class="museum__bar">
          <span class="museum__name">Atrium</span>
          <h1>Ground floor</h1>
        </header>
        <FloorPlan room={work()?.room ?? room()} work={work()} onChooseRoom={showRoom} onChooseWork={showWork} />
        <Show when={!open()}>
          <button ref={opener} type="button" class="button button--primary museum__open" onClick={showSheet}>
            <i class="icon icon--list" />
            Show the works
          </button>
        </Show>
      </main>

      <SnapSheet
        open={open()}
        onOpenChange={setOpen}
        stops={stops}
        stop={stop()}
        onStopChange={setStop}
        onMove={setPosition}
        aria-label="Works"
        escToClose={false}
        onKeyDown={event => event.key === 'Escape' && back()}
        header={(
          <div class="works__header">
            <div aria-live="polite">
              <h2 ref={leadFocus()} tabindex="-1" class={work() && 'work-title'}>{shown().title}</h2>
              <p class="muted">{shown().line}</p>
            </div>
            <button type="button" class="icon-button" aria-label={shown().back} onClick={back}>
              <i class="icon icon--x" />
            </button>
          </div>
        )}
      >
        <Show when={work()} keyed fallback={<WorkList groups={groups()} onChoose={showWork} />}>
          {work => <WorkDetails work={work} />}
        </Show>
      </SnapSheet>
    </div>
  )
}
