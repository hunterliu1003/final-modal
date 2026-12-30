import { FinalModal } from '@final-modal/react'
import { useState } from 'react'
import { choices, initial, switches } from './options'
import './playground.css'

const works = ['wheat-field-with-cypresses', 'great-wave', 'harvesters']
const choiceNames = Object.keys(choices) as (keyof typeof choices)[]

export default function Demo() {
  const [open, setOpen] = useState(false)
  const [anotherOpen, setAnotherOpen] = useState(false)
  const [options, setOptions] = useState(initial)

  return (
    <>
      <main className="stage playground">
        <div className="playground__text">
          <h1>Try the options</h1>
          <p>They are in the modal itself, so you see at once what each of them does.</p>
          <button type="button" className="button" onClick={() => setOpen(!open)}>
            {open ? 'Close the modal' : 'Open the modal'}
          </button>
        </div>
        {works.map(work => <img key={work} src={`art/${work}-1400.webp`} alt="" />)}
      </main>

      <FinalModal
        {...options}
        focusTrap={options.focusTrap && {}}
        open={open}
        onOpenChange={setOpen}
        className="options"
        overlayClassName="options__overlay"
        contentClassName="options__content"
        swipeBanner={<div className="options__banner">Swipe from here</div>}
        aria-labelledby="options-title"
      >
        <h2 id="options-title">Options</h2>
        <div className="options__list">
          {switches.map(name => (
            <label key={name}>
              {name}
              <input
                type="checkbox"
                className="checkbox icon--check"
                checked={options[name]}
                onChange={event => setOptions({ ...options, [name]: event.target.checked })}
              />
            </label>
          ))}
          {choiceNames.map(name => (
            <label key={name}>
              {name}
              {/** By its place in the list: the value of an option is always a string, and the threshold a number. */}
              <select value={options[name]} onChange={event => setOptions({ ...options, [name]: choices[name][event.target.selectedIndex] })}>
                {choices[name].map(value => <option key={value}>{value}</option>)}
              </select>
            </label>
          ))}
        </div>
        <div className="options__buttons">
          <button type="button" className="button" onClick={() => setOptions(initial)}>Reset</button>
          <button type="button" className="button" onClick={() => setAnotherOpen(true)}>Open another</button>
          <button type="button" className="button button--primary" onClick={() => setOpen(false)}>Close</button>
        </div>
      </FinalModal>

      <FinalModal
        open={anotherOpen}
        onOpenChange={setAnotherOpen}
        className="options"
        overlayClassName="options__overlay"
        contentClassName="options__content options__content--small"
        overlayTransition="vfm-fade"
        contentTransition="vfm-fade"
        aria-labelledby="another-title"
      >
        <h2 id="another-title">Another modal</h2>
        <p>The one below keeps its overlay when overlayBehavior is persist.</p>
        <div className="options__buttons">
          <button type="button" className="button button--primary" onClick={() => setAnotherOpen(false)}>Close</button>
        </div>
      </FinalModal>
    </>
  )
}
