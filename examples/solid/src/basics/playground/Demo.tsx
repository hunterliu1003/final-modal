import { FinalModal } from '@final-modal/solid'
import { createSignal, createStore, For } from 'solid-js'
import { choices, initial, switches } from './options'
import './playground.css'

const works = ['wheat-field-with-cypresses', 'great-wave', 'harvesters']
const choiceNames = Object.keys(choices) as (keyof typeof choices)[]

export default function Demo() {
  const [open, setOpen] = createSignal(false)
  const [anotherOpen, setAnotherOpen] = createSignal(false)
  const [options, setOptions] = createStore({ ...initial })

  function change(part: Partial<typeof initial>) {
    setOptions((draft) => {
      Object.assign(draft, part)
    })
  }

  return (
    <>
      <main class="stage playground">
        <div class="playground__text">
          <h1>Try the options</h1>
          <p>They are in the modal itself, so you see at once what each of them does.</p>
          <button type="button" class="button" onClick={() => setOpen(!open())}>
            {open() ? 'Close the modal' : 'Open the modal'}
          </button>
        </div>
        <For each={works}>{work => <img src={`art/${work}-1400.webp`} alt="" />}</For>
      </main>

      <FinalModal
        {...options}
        focusTrap={options.focusTrap && {}}
        open={open()}
        onOpenChange={setOpen}
        class="options"
        overlayClass="options__overlay"
        contentClass="options__content"
        swipeBanner={<div class="options__banner">Swipe from here</div>}
        aria-labelledby="options-title"
      >
        <h2 id="options-title">Options</h2>
        <div class="options__list">
          <For each={switches}>
            {name => (
              <label>
                {name}
                <input
                  type="checkbox"
                  class="checkbox icon--check"
                  checked={options[name]}
                  onChange={event => change({ [name]: event.currentTarget.checked })}
                />
              </label>
            )}
          </For>
          <For each={choiceNames}>
            {name => (
              <label>
                {name}
                {/** By its place in the list: the value of an option is always a string, and the threshold a number. */}
                <select value={options[name]} onChange={event => change({ [name]: choices[name][event.currentTarget.selectedIndex] })}>
                  <For each={choices[name]}>{value => <option>{value}</option>}</For>
                </select>
              </label>
            )}
          </For>
        </div>
        <div class="options__buttons">
          <button type="button" class="button" onClick={() => change(initial)}>Reset</button>
          <button type="button" class="button" onClick={() => setAnotherOpen(true)}>Open another</button>
          <button type="button" class="button button--primary" onClick={() => setOpen(false)}>Close</button>
        </div>
      </FinalModal>

      <FinalModal
        open={anotherOpen()}
        onOpenChange={setAnotherOpen}
        class="options"
        overlayClass="options__overlay"
        contentClass="options__content options__content--small"
        overlayTransition="vfm-fade"
        contentTransition="vfm-fade"
        aria-labelledby="another-title"
      >
        <h2 id="another-title">Another modal</h2>
        <p>The one below keeps its overlay when overlayBehavior is persist.</p>
        <div class="options__buttons">
          <button type="button" class="button button--primary" onClick={() => setAnotherOpen(false)}>Close</button>
        </div>
      </FinalModal>
    </>
  )
}
