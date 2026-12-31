import type { FinalModalElement } from '@final-modal/web'
import { modals } from '@final-modal/web'
import { nudge } from './motion'
import './panel.css'

interface PanelOptions {
  /** Meanwhile nothing closes the panel. */
  isBusy?: () => boolean
}

export function makePanel(panel: FinalModalElement, { isBusy }: PanelOptions = {}) {
  const content = panel.querySelector<HTMLElement>('.panel__content')!
  const body = panel.querySelector('.panel__body')!
  const status = panel.querySelector('.panel__content > [role="status"]')!

  /** How many panels lie on top of this one. One that leaves does not count any more, and keeps its own place in the stack. */
  modals.subscribe(() => {
    const staying = modals.opened.filter(({ status }) => status !== 'closing')
    const index = staying.findIndex(({ modalId }) => modalId === panel.id)
    if (index >= 0)
      content.style.setProperty('--above', `${staying.length - 1 - index}`)
  })

  panel.addEventListener('beforeopen', () => {
    /** The content stays in the page, and would be where somebody has scrolled it the last time. */
    if (panel.status === 'closed')
      requestAnimationFrame(() => [content, body].forEach(part => part.scrollTo({ top: 0, behavior: 'instant' })))
  })

  panel.addEventListener('beforeclose', (event) => {
    if (!isBusy?.())
      return
    event.preventDefault()
    nudge(content)
    /** The same text in a new element: that is how a screen reader says it again. */
    status.replaceChildren(status.firstElementChild!.cloneNode(true))
  })
}
