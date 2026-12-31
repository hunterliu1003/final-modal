import type { ModalLifecycleProps } from '@final-modal/solid'
import type { JSX } from '@solidjs/web'
import type { Place } from './floating-window'
import { FinalModal } from '@final-modal/solid'
import { createSignal, omit, untrack } from 'solid-js'
import { WindowFrame } from './WindowFrame'
import './floating-window.css'

interface FloatingWindowProps extends ModalLifecycleProps {
  title: string
  /** Where it opens first: `100cqw` and `100cqh` are the right and the bottom of the screen. */
  start: Place
  min: { width: string, height: string }
  children: JSX.Element
}

/** Where it was moved to is in here, not in the modal, and stays while that is closed. */
export function FloatingWindow(props: FloatingWindowProps) {
  const rest = omit(props, 'title', 'start', 'min', 'children')
  const [place, setPlace] = createSignal(untrack(() => props.start))
  const [level, setLevel] = createSignal(0)

  return (
    <FinalModal
      {...rest}
      class="window"
      contentClass="window__content"
      contentStyle={{
        '--left': place().left,
        '--top': place().top,
        '--width': place().width,
        '--height': place().height,
        '--min-width': props.min.width,
        '--min-height': props.min.height,
      }}
      contentTransition="window"
      zIndexFn={() => 100 + level()}
      background="interactive"
      focusTrap={false}
      lockScroll={false}
      hideOverlay
      aria-label={props.title}
    >
      <WindowFrame title={props.title} onPlaceChange={part => setPlace(place => ({ ...place, ...part }))} onLevelChange={setLevel}>
        {props.children}
      </WindowFrame>
    </FinalModal>
  )
}
