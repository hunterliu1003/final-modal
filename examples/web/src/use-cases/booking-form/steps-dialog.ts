import type { FinalModalElement } from '@final-modal/web'
import { autoHeight } from '../../lib/auto-height'
import { showField } from '../../lib/show-field'
import { followKeyboard } from './keyboard'
import './steps-dialog.css'

interface StepsDialogOptions {
  /** The visitor wants to go on from the step that is here. */
  onNext: () => void
  /** There is another step now. */
  onStep: (step: number) => void
}

/** Leads through the steps in a dialog. The last one is the end: it is not counted, and nothing goes back from it. */
export function makeStepsDialog(dialog: FinalModalElement, { onNext, onStep }: StepsDialogOptions) {
  const form = dialog.querySelector('form')!
  const back = dialog.querySelector<HTMLElement>('.steps__back')!
  const count = dialog.querySelector<HTMLElement>('.steps__count')!
  const panels = [...dialog.querySelectorAll<HTMLElement>('.steps__panel')]
  const last = panels.length - 1
  let step = 0
  let movedAt = 0

  const heading = () => panels[step].querySelector('h2')!

  function goTo(next: number) {
    if (next === step)
      return
    step = next
    movedAt = performance.now()
    panels.forEach((panel, index) => {
      panel.dataset.place = index < step ? 'before' : index > step ? 'after' : 'here'
      panel.inert = index !== step
    })
    back.hidden = !step || step === last
    count.hidden = step === last
    count.textContent = `Step ${step + 1} of ${last}`
    count.style.setProperty('--progress', `${(step + 1) / last}`)
    onStep(step)
    heading().focus()
  }

  dialog.focusTrap = { initialFocus: heading }
  back.addEventListener('click', () => goTo(step - 1))

  form.addEventListener('submit', (event) => {
    event.preventDefault()
    if (step === last) {
      dialog.close()
      return
    }
    const from = step
    onNext()
    /** To the first field in which the step found something wrong. */
    if (step === from)
      panels[step].querySelector<HTMLElement>(':is(input[aria-invalid="true"], [aria-invalid="true"] input:enabled)')?.focus()
  })

  /** The second press of a double one was meant for the step before, not for what lies under the finger now. A key has no `detail`. */
  form.addEventListener('click', (event) => {
    if (event.detail && performance.now() - movedAt < 300) {
      event.preventDefault()
      event.stopPropagation()
    }
  }, { capture: true })

  form.addEventListener('focusin', showField)
  followKeyboard()
  autoHeight(dialog.querySelector('.steps__box')!, dialog.querySelector('.steps__panels')!)

  /** Where it is a sheet, it can be swiped away. The styles change at the same width. */
  const phone = matchMedia('(max-width: 40rem)')
  const setSwipe = () => dialog.swipeToClose = phone.matches ? 'down' : 'none'
  setSwipe()
  phone.addEventListener('change', setSwipe)

  return { goTo }
}
