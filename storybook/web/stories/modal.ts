import type { Args } from '@storybook/web-components-vite'
import type { TemplateResult } from 'lit'
import { modals } from '@final-modal/web'
import { html, nothing } from 'lit'
import { ref } from 'lit/directives/ref.js'
import { overlays } from '../../shared/texts'

interface Content {
  id?: string
  open?: boolean
  style?: string
  titleId: string
  title: string
  text: string
  level?: number
  field?: boolean
  buttons?: unknown
}

/** The options of an element are properties. */
export const set = (options: object) => ref(element => element && Object.assign(element, options))

/** The `<final-modal>` or `<final-dialog>` that a button is in. */
export const closeOwn = (event: Event) => (event.currentTarget as Element).closest<HTMLElementTagNameMap['final-modal']>('final-modal, final-dialog')!.close()

export function modal({ look, beforeopen, opened, beforeclose, closed, openchange, clickoutside, ...options }: Args, { id, open = false, style, titleId, title, text, level = 1, field, buttons }: Content) {
  return html`
    <final-modal
      id=${id ?? nothing}
      ?open=${open}
      class="modal"
      style=${style ?? nothing}
      aria-labelledby=${titleId}
      ${set(options)}
      @beforeopen=${beforeopen}
      @opened=${opened}
      @beforeclose=${beforeclose}
      @closed=${closed}
      @openchange=${openchange}
      @clickoutside=${clickoutside}
    >
      <div class=${look} style="--level: ${level}">
        <h2 id=${titleId} class="modal__title">${title}</h2>
        <p class="modal__text">${text}</p>
        ${field ? html`<label class="modal__field">Note <input></label>` : nothing}
        <div class="modal__buttons">
          ${buttons}
          <button type="button" class="button" @click=${closeOwn}>Close</button>
        </div>
      </div>
    </final-modal>
  `
}

/** Each one opens the next, up to the `last`. */
export function anotherModal(args: Args, last = 2, level = 2): TemplateResult {
  const overlayBehavior = level < last ? 'persist' : 'auto'
  return html`
    <button
      type="button"
      class="button button--primary"
      @click=${(event: Event) => (event.currentTarget as Element).parentElement!.querySelector('final-modal')!.show()}
    >
      Open another
    </button>
    ${modal({ ...args, overlayBehavior }, {
      titleId: `modal-title-${level}`,
      title: `Modal ${level}`,
      text: overlays[overlayBehavior],
      level,
      buttons: [
        level < last ? anotherModal(args, last, level + 1) : nothing,
        level > 2 && level === last ? html`<button type="button" class="button button--primary" @click=${modals.closeAll}>Close all</button>` : nothing,
      ],
    })}
  `
}
