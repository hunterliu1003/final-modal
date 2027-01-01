import type { FinalModalElement } from '@final-modal/web'
import './responsive-modal.css'

/** What CSS cannot decide about it: from 40rem up, it is a dialog, which comes in its own way and is not swiped away. */
export function makeResponsiveModal(modal: FinalModalElement) {
  const body = modal.querySelector<HTMLElement>('.responsive-modal__body')!

  const wide = matchMedia('(width >= 40rem)')
  const setForm = () => {
    modal.contentTransition = wide.matches ? 'responsive-modal-dialog' : 'responsive-modal-sheet'
    modal.swipeToClose = wide.matches ? 'none' : 'down'
  }
  setForm()
  wide.addEventListener('change', setForm)

  /** Not `autofocus`: the sheet starts below the screen, and Safari would scroll the page around a frame down to it. */
  modal.focusTrap = { initialFocus: () => body.focus({ preventScroll: true }) }

  /** The text stays in the page, and would be where somebody has scrolled it the last time. */
  modal.addEventListener('beforeopen', () => {
    if (modal.status === 'closed')
      requestAnimationFrame(() => body.scrollTop = 0)
  })
}
