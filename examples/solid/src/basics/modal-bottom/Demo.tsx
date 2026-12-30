import { FinalModal } from '@final-modal/solid'
import { createMemo, createSignal, For } from 'solid-js'
import { periods, places, works } from './works'
import './filter-sheet.css'

export default function Demo() {
  const [open, setOpen] = createSignal(false)
  const [period, setPeriod] = createSignal('')
  const [place, setPlace] = createSignal('')

  const found = createMemo(() => {
    const { length } = works.filter(work => (!period() || work.period === period()) && (!place() || work.place === place()))
    return length === 1 ? '1 work' : `${length} works`
  })

  return (
    <>
      <main class="stage">
        <h1>{found()}</h1>
        <p>{`${period() || 'Any time'}, ${place() || 'anywhere'}`}</p>
        <button type="button" class="button" onClick={() => setOpen(true)}>
          <i class="icon icon--filter" />
          Filter
        </button>
      </main>

      <FinalModal
        open={open()}
        onOpenChange={setOpen}
        class="filter"
        overlayClass="filter__overlay"
        contentClass="filter__content"
        overlayTransition="filter"
        contentTransition="filter"
        swipeToClose="down"
        aria-labelledby="filter-title"
      >
        <div class="filter__handle" />
        <h2 id="filter-title">Filter</h2>
        <div class="filter__options">
          <fieldset>
            <legend>Period</legend>
            <div>
              <For each={['', ...periods]}>
                {option => (
                  <label>
                    <input type="radio" name="period" checked={period() === option} onChange={() => setPeriod(option)} />
                    {option || 'Any time'}
                  </label>
                )}
              </For>
            </div>
          </fieldset>
          <fieldset>
            <legend>Place</legend>
            <div>
              <For each={['', ...places]}>
                {option => (
                  <label>
                    <input type="radio" name="place" checked={place() === option} onChange={() => setPlace(option)} />
                    {option || 'Anywhere'}
                  </label>
                )}
              </For>
            </div>
          </fieldset>
        </div>
        <button type="button" class="button button--primary" onClick={() => setOpen(false)}>{`Show ${found()}`}</button>
      </FinalModal>
    </>
  )
}
