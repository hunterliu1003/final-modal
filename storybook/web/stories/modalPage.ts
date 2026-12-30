import type { Args } from '@storybook/web-components-vite'
import { html, LitElement, nothing } from 'lit'
import { refused, texts } from '../../shared/texts'
import { anotherModal, modal } from './modal'
import { pageBehind } from './pageBehind'

/** With `last`, its modal opens others, up to that one. */
export function modalPage(args: Args, name: string, { status, last, style }: { status?: string, last?: number, style?: string } = {}) {
  return html`
    ${pageBehind(() => document.querySelector('final-modal')!.show(), status)}
    ${modal(args, {
      open: true,
      style,
      titleId: 'modal-title',
      title: name,
      text: status ?? texts[name],
      field: true,
      buttons: last ? anotherModal(args, last) : nothing,
    })}
  `
}

customElements.define('stopped-page', class extends LitElement {
  static properties = { args: { attribute: false }, left: { state: true } }

  declare args: Args
  declare left: number

  constructor() {
    super()
    /** It opens at once the first time. */
    this.left = 0
  }

  /** The styles of the page are for it as well. */
  createRenderRoot() {
    return this
  }

  render() {
    return modalPage({ ...this.args, beforeopen: this.#refuse(this.args.beforeopen), beforeclose: this.#refuse(this.args.beforeclose) }, 'Stopped', { status: refused(this.left) })
  }

  #refuse(tell: (event: Event) => void) {
    return (event: Event) => {
      if (this.left > 0)
        event.preventDefault()
      this.left = this.left > 0 ? this.left - 1 : 3
      tell(event)
    }
  }
})
