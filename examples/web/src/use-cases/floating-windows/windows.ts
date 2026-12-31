import type { FinalModalElement } from '@final-modal/web'
import { makeFloating } from './floating-window'
import './floating-window.css'

/** Moves a window by its title bar, resizes it by its corner, and keeps the button that opens and closes it up to date. */
export function makeWindow(modal: FinalModalElement, opener: HTMLElement) {
  const content = modal.querySelector<HTMLElement>('.window__content')!
  const bar = modal.querySelector<HTMLElement>('.window__bar')!
  const corner = modal.querySelector<HTMLElement>('.window__corner')!

  makeFloating(bar, corner, {
    change(place) {
      for (const [side, length] of Object.entries(place))
        content.style.setProperty(`--${side}`, length)
    },
    level: level => modal.zIndexFn = () => 100 + level,
  })

  modal.addEventListener('openchange', ({ detail }) => {
    opener.ariaPressed = `${detail.open}`
    /** Without a focus trap, the modal leaves the focus alone. */
    if (!detail.open && modal.contains(document.activeElement))
      opener.focus()
  })
}
