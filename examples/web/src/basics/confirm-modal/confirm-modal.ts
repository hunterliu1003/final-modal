import { createModal } from '@final-modal/web'
import './confirm-modal.css'

export interface Question {
  title: string
  text: string
  /** What the two buttons do, in a word or two. */
  yes: string
  no: string
  danger?: boolean
}

interface ConfirmModalOptions extends Question {
  onConfirm: () => void
  onClosed?: () => void
}

let count = 0

export function createConfirmModal({ title, text, yes, no, danger, onConfirm, onClosed }: ConfirmModalOptions) {
  const id = `confirm-${++count}`
  let harmless: HTMLElement

  return createModal({
    attributes: { 'class': 'confirm', 'aria-labelledby': `${id}-title`, 'aria-describedby': `${id}-text` },
    overlayTransition: 'confirm',
    contentTransition: 'confirm',
    focusTrap: { initialFocus: () => harmless.focus({ preventScroll: true }) },
    onClosed,
    content({ close }) {
      const content = document.createRange().createContextualFragment(`
        <div slot="overlay" class="confirm__overlay"></div>
        <div class="confirm__content">
          <h2 id="${id}-title"></h2>
          <p id="${id}-text"></p>
          <div class="confirm__buttons">
            <button type="button" class="button"></button>
            <button type="button" class="button ${danger ? 'confirm__danger' : 'button--primary'}"></button>
          </div>
        </div>
      `)
      /** Not as HTML: a question may quote what somebody typed. */
      content.querySelector('h2')!.textContent = title
      content.querySelector('p')!.textContent = text

      const [keep, confirm] = content.querySelectorAll('button')
      keep.textContent = no
      keep.addEventListener('click', close)
      confirm.textContent = yes
      confirm.addEventListener('click', onConfirm)
      harmless = keep

      return content
    },
  })
}
