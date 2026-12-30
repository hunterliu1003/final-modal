import type { Args } from '@storybook/web-components-vite'
import { html, nothing } from 'lit'
import { texts } from '../../shared/texts'
import { closeOwn, set } from './modal'
import { pageBehind } from './pageBehind'

/** The browser has `closedby`, `cancel` and `close` on the `<dialog>`, and everything else is on the element around it. */
export function dialogPage({ beforeopen, opened, beforeclose, closed, openchange, cancel, close, closedby, ...options }: Args, name: string, buttons: unknown = nothing) {
  return html`
    ${pageBehind(() => document.querySelector('final-dialog')!.show())}
    <final-dialog
      open
      ${set(options)}
      @beforeopen=${beforeopen}
      @opened=${opened}
      @beforeclose=${beforeclose}
      @closed=${closed}
      @openchange=${openchange}
    >
      <dialog class="card" aria-labelledby="dialog-title" closedby=${closedby ?? nothing} @cancel=${cancel} @close=${close}>
        <h2 id="dialog-title" class="modal__title">${name}</h2>
        <p class="modal__text">${texts[name]}</p>
        <div class="modal__buttons">
          ${buttons}
          <button type="button" class="button" @click=${closeOwn}>Close</button>
        </div>
      </dialog>
    </final-dialog>
  `
}
