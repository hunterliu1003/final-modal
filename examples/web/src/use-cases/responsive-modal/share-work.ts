import type { FinalModalElement } from '@final-modal/web'
import { makeCopyButton } from './copy-button'

export function makeShareWork(modal: FinalModalElement) {
  const copyButtons = modal.querySelectorAll<HTMLButtonElement>('.copy')
  const footer = modal.querySelector('.responsive-modal__footer')!
  const shared = {
    title: modal.querySelector('.work-title')!.textContent,
    url: copyButtons[0].value,
  }

  copyButtons.forEach(makeCopyButton)

  if (navigator.canShare?.(shared)) {
    /** Closing the sheet of the system without sharing rejects. */
    footer.querySelector('button')!.addEventListener('click', () => navigator.share(shared).catch(() => {}))
  }
  else {
    /** Not just hidden: the last part of the modal has the room at its lower edge. */
    footer.remove()
  }
}
