import { FinalModal } from '@final-modal/solid'
import { createSignal, For } from 'solid-js'
import { rules } from './rules'
import './visitor-rules.css'

export default function Demo() {
  const [open, setOpen] = createSignal(false)

  return (
    <>
      <main class="stage">
        <h1>Before you come</h1>
        <p>Ten short rules keep the art safe, and the rooms pleasant.</p>
        <button type="button" class="button" onClick={() => setOpen(true)}>Visitor rules</button>
        <img class="rules__picture" src="art/harvesters-1400.webp" alt="" />
      </main>

      <FinalModal
        open={open()}
        onOpenChange={setOpen}
        class="rules"
        overlayClass="rules__overlay"
        contentClass="rules__content"
        overlayTransition="rules"
        contentTransition="rules"
        focusTrap={{ initialFocus: '.rules__text' }}
        aria-labelledby="rules-title"
      >
        <div class="rules__header">
          <h2 id="rules-title">Visitor rules</h2>
          <button type="button" class="icon-button" aria-label="Close" onClick={() => setOpen(false)}>
            <i class="icon icon--x" />
          </button>
        </div>
        {/** It has the focus, so the arrow keys scroll it. */}
        <div class="rules__text" tabindex="0" role="region" aria-labelledby="rules-title">
          <ol>
            <For each={rules}>
              {rule => (
                <li>
                  <h3>{rule.title}</h3>
                  <p>{rule.text}</p>
                </li>
              )}
            </For>
          </ol>
        </div>
        <div class="rules__footer">
          <button type="button" class="button button--primary" onClick={() => setOpen(false)}>Got it</button>
        </div>
      </FinalModal>
    </>
  )
}
