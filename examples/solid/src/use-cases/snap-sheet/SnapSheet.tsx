import type { FinalModalProps, ModalLifecycleProps } from '@final-modal/solid'
import type { JSX } from '@solidjs/web'
import type { SheetPosition, SheetStop } from './sheet'
import { FinalModal } from '@final-modal/solid'
import { createEffect, createSignal, Loading, omit, onSettled } from 'solid-js'
import { createSheet } from './sheet'
import './snap-sheet.css'

interface SnapSheetProps extends ModalLifecycleProps, Pick<FinalModalProps, 'aria-label' | 'escToClose' | 'onKeyDown'> {
  /** From the lowest to the highest one. */
  stops: SheetStop[]
  /** The place of the current stop in `stops`. */
  stop: number
  onStopChange: (stop: number) => void
  /** In every frame in which it moves. */
  onMove: (position: SheetPosition) => void
  header: JSX.Element
  children: JSX.Element
}

/** Keeps the Tab key inside. A drag to the top moves no focus, and the page decides where it goes after closing. */
const trap = { initialFocus: false, returnFocusOnDeactivate: false } as const

const steps: Record<string, number> = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, Home: -Infinity, End: Infinity }

export function SnapSheet(props: SnapSheetProps) {
  const rest = omit(props, 'stops', 'stop', 'onStopChange', 'onMove', 'header', 'children')
  /** The sheet takes over from the page while it is all the way up, unless there is room beside it. */
  const [covers, setCovers] = createSignal(false)

  /** Set by a function: with `ref={header}`, Solid keeps the element of last time in memory, and the modal around it. */
  let header!: HTMLDivElement
  let sheet: ReturnType<typeof createSheet>

  /** Makes the sheet for as long as its list is on the page. */
  function slide(close: () => void) {
    let list!: HTMLDivElement
    onSettled(() => {
      sheet = createSheet({
        panel: header.parentElement!,
        header,
        list,
        stops: props.stops,
        move(position) {
          setCovers(position.cover >= 1)
          props.onMove(position)
        },
        settle: stop => props.onStopChange(stop),
        close,
      })
      /** One that a server has rendered open does not enter. */
      sheet.open(props.stop, () => {})
      return sheet.destroy
    })
    createEffect(() => props.stop, stop => sheet.moveTo(stop), { defer: true })
    return (element: HTMLDivElement) => {
      list = element
    }
  }

  function go(stop: number) {
    props.onStopChange(Math.min(Math.max(stop, 0), props.stops.length - 1))
  }

  function onKeyDown(event: KeyboardEvent) {
    const step = steps[event.key]
    if (!step || event.altKey || event.ctrlKey || event.metaKey)
      return
    event.preventDefault()
    go(props.stop + step)
  }

  /** What the keyboard has reached has to show. */
  function onFocusIn({ target }: { target: Element }) {
    if (target.matches(':focus-visible'))
      go(Math.max(props.stop, 1))
  }

  return (
    <FinalModal
      {...rest}
      contentClass="sheet__panel"
      contentTransition={{
        onEnter: (_, done) => sheet.open(props.stop, done),
        onLeave: (_, done) => sheet.close(done),
      }}
      background={covers() ? 'non-interactive' : 'interactive'}
      clickToClose={false}
      focusTrap={covers() && trap}
      lockScroll={false}
      hideOverlay
      onClickOutside={() => go(props.stop - 1)}
    >
      {({ close }) => (
        <>
          <div ref={(element) => { header = element }} class="sheet__header">
            <button
              type="button"
              class="sheet__handle"
              role="slider"
              aria-label="Height"
              aria-orientation="vertical"
              aria-valuemin="0"
              aria-valuemax={props.stops.length - 1}
              aria-valuenow={props.stop}
              aria-valuetext={props.stops[props.stop]!.label}
              onClick={() => props.onStopChange((props.stop + 1) % props.stops.length)}
              onKeyDown={onKeyDown}
            />
            <Loading>{props.header}</Loading>
          </div>
          <div ref={slide(close)} class="sheet__list" tabindex="0" onFocusIn={onFocusIn}>
            <Loading>{props.children}</Loading>
          </div>
        </>
      )}
    </FinalModal>
  )
}
