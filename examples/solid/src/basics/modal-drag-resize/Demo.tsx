import { FinalModal } from '@final-modal/solid'
import { createEffect, createSignal } from 'solid-js'
import { makeMovable } from './movable'
import './notes-window.css'

const works = [
  { title: 'Irises at Yatsuhashi', image: 'art/irises-at-yatsuhashi-1400.webp' },
  { title: 'Wheat Field with Cypresses', image: 'art/wheat-field-with-cypresses-1400.webp' },
  { title: 'The Harvesters', image: 'art/harvesters-1400.webp' },
]

export default function Demo() {
  const [index, setIndex] = createSignal(0)
  const work = () => works[index() % works.length]

  const [open, setOpen] = createSignal(false)
  const [place, setPlace] = createSignal({ x: 24, y: 24 })

  let opener!: HTMLButtonElement
  let field!: HTMLTextAreaElement
  /** A signal, because what is in a modal may come later than the page. */
  const [bar, setBar] = createSignal<HTMLElement>()
  createEffect(bar, bar => bar && makeMovable(bar, setPlace))

  return (
    <>
      <main class="stage">
        <img class="work" src={work().image} alt="" />
        <h1 class="work-title">{work().title}</h1>
        <div class="work__buttons">
          <button ref={opener} type="button" class="button" aria-pressed={open() ? 'true' : 'false'} onClick={() => setOpen(!open())}>
            <i class="icon icon--sticky-note" />
            Notes
          </button>
          <button type="button" class="button" onClick={() => setIndex(index() + 1)}>Next work</button>
        </div>
      </main>

      {/** Without a focus trap, the focus is yours to move. */}
      <FinalModal
        open={open()}
        onOpenChange={setOpen}
        keepMounted
        background="interactive"
        focusTrap={false}
        lockScroll={false}
        hideOverlay
        contentClass="notes__content"
        contentTransition="notes"
        contentStyle={{ '--x': `${place().x}px`, '--y': `${place().y}px` }}
        aria-label="Notes"
        onOpened={() => field.focus()}
        onClosed={() => opener.focus()}
      >
        {/** Without a tabindex, Safari gives a button that is pressed no focus. The arrow keys need it. */}
        <button ref={setBar} type="button" tabindex="0" class="notes__bar" aria-label="Notes, move with the arrow keys">Notes</button>
        <button type="button" class="icon-button" aria-label="Close" onClick={() => setOpen(false)}>
          <i class="icon icon--x" />
        </button>
        <textarea ref={field} aria-label="Your notes" placeholder="What do you see?" />
      </FinalModal>
    </>
  )
}
