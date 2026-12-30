import type { FinalModalElement } from '@final-modal/web'
import type { SheetPosition, SheetStop } from './sheet'
import { createSheet } from './sheet'
import './snap-sheet.css'

interface SnapSheetOptions {
  /** From the lowest to the highest one. */
  stops: SheetStop[]
  /** Where it starts: a place in `stops`. */
  stop: number
  /** Called in every frame in which it moves. */
  onMove: (position: SheetPosition) => void
}

/** Keeps the Tab key inside. A drag to the top moves no focus, and the page decides where it goes after closing. */
const trap = { initialFocus: false, returnFocusOnDeactivate: false } as const

const steps: Record<string, number> = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, Home: -Infinity, End: Infinity }

export function makeSnapSheet(modal: FinalModalElement, { stops, stop, onMove }: SnapSheetOptions) {
  const panel = modal.querySelector<HTMLElement>('.sheet__panel')!
  const header = panel.querySelector<HTMLElement>('.sheet__header')!
  const handle = panel.querySelector<HTMLElement>('.sheet__handle')!
  const list = panel.querySelector<HTMLElement>('.sheet__list')!
  let sheet: ReturnType<typeof createSheet> | undefined

  function show(done = () => {}) {
    if (!sheet) {
      /** The list stays in the page, and would be where somebody has scrolled it the last time. */
      list.scrollTop = 0
      sheet = createSheet({ panel, header, list, stops, move, settle: setStop, close: () => modal.close() })
    }
    sheet.open(stop, done)
  }

  modal.contentTransition = {
    onEnter: (_, done) => show(done),
    onLeave: (_, done) => sheet!.close(done),
    onAfterLeave() {
      sheet!.destroy()
      sheet = undefined
    },
  }
  /** One that is open in the HTML of the page has no enter transition. */
  modal.addEventListener('opened', () => sheet ?? show())
  if (modal.status === 'opened')
    show()

  function move(position: SheetPosition) {
    /** The sheet takes over from the page while it is all the way up, unless there is room beside it. */
    const covers = position.cover >= 1
    if (covers !== (modal.background === 'non-interactive')) {
      modal.background = covers ? 'non-interactive' : 'interactive'
      modal.focusTrap = covers && trap
    }
    onMove(position)
  }

  function setStop(next: number) {
    stop = Math.min(Math.max(next, 0), stops.length - 1)
    handle.ariaValueNow = `${stop}`
    handle.ariaValueText = stops[stop].label
    sheet?.moveTo(stop)
  }

  handle.ariaValueMax = `${stops.length - 1}`
  setStop(stop)

  handle.addEventListener('click', () => setStop((stop + 1) % stops.length))
  handle.addEventListener('keydown', (event) => {
    const step = steps[event.key]
    if (!step || event.altKey || event.ctrlKey || event.metaKey)
      return
    event.preventDefault()
    setStop(stop + step)
  })
  /** What the keyboard has reached has to show. */
  list.addEventListener('focusin', ({ target }) => {
    if ((target as Element).matches(':focus-visible'))
      setStop(Math.max(stop, 1))
  })
  modal.addEventListener('clickoutside', () => setStop(stop - 1))

  return {
    get stop() {
      return stop
    },
    setStop,
  }
}
