import { FinalModal } from '@final-modal/solid'
import { createSignal, For } from 'solid-js'
import { work } from './wall-text'
import './wall-text.css'

export default function Demo() {
  const [open, setOpen] = createSignal(false)

  return (
    <>
      <main class="stage">
        <h1 class="work-title">{work.title}</h1>
        <p>{work.label}</p>
        <button type="button" class="button" onClick={() => setOpen(true)}>Read the wall text</button>
      </main>

      <FinalModal
        open={open()}
        onOpenChange={setOpen}
        contentClass="wall-text"
        contentTransition="wall-text"
        hideOverlay
        aria-labelledby="wall-text-title"
      >
        <img src={work.image} alt={work.alt} />
        <div class="wall-text__text">
          <h2 id="wall-text-title" class="work-title">{work.title}</h2>
          <p class="muted">{work.label}</p>
          <For each={work.text}>{paragraph => <p>{paragraph}</p>}</For>
        </div>
        <button type="button" class="icon-button" aria-label="Close" onClick={() => setOpen(false)}>
          <i class="icon icon--x" />
        </button>
      </FinalModal>
    </>
  )
}
