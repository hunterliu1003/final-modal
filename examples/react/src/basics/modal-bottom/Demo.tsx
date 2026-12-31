import { FinalModal } from '@final-modal/react'
import { useState } from 'react'
import { periods, places, works } from './works'
import './filter-sheet.css'

export default function Demo() {
  const [open, setOpen] = useState(false)
  const [period, setPeriod] = useState('')
  const [place, setPlace] = useState('')

  const { length } = works.filter(work => (!period || work.period === period) && (!place || work.place === place))
  const found = length === 1 ? '1 work' : `${length} works`

  return (
    <>
      <main className="stage">
        <h1>{found}</h1>
        <p>{`${period || 'Any time'}, ${place || 'anywhere'}`}</p>
        <button type="button" className="button" onClick={() => setOpen(true)}>
          <i className="icon icon--filter" />
          Filter
        </button>
      </main>

      <FinalModal
        open={open}
        onOpenChange={setOpen}
        className="filter"
        overlayClassName="filter__overlay"
        contentClassName="filter__content"
        overlayTransition="filter"
        contentTransition="filter"
        swipeToClose="down"
        aria-labelledby="filter-title"
      >
        <div className="filter__handle" />
        <h2 id="filter-title">Filter</h2>
        <div className="filter__options">
          <fieldset>
            <legend>Period</legend>
            <div>
              {['', ...periods].map(option => (
                <label key={option}>
                  <input type="radio" name="period" checked={period === option} onChange={() => setPeriod(option)} />
                  {option || 'Any time'}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Place</legend>
            <div>
              {['', ...places].map(option => (
                <label key={option}>
                  <input type="radio" name="place" checked={place === option} onChange={() => setPlace(option)} />
                  {option || 'Anywhere'}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <button type="button" className="button button--primary" onClick={() => setOpen(false)}>{`Show ${found}`}</button>
      </FinalModal>
    </>
  )
}
