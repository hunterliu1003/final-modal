import { createModal, modals } from '@final-modal/web'
import { html, LitElement, render } from 'lit'
import { texts } from '../../shared/texts'
import { modal } from './modal'
import { pageBehind } from './pageBehind'

const fades = { contentTransition: 'vfm-fade', overlayTransition: 'vfm-fade' }

customElements.define('confirm-page', class extends LitElement {
  static properties = { answer: { state: true } }

  declare answer: string

  readonly #question = createModal({
    ...fades,
    attributes: { 'class': 'modal', 'aria-labelledby': 'modal-title' },
    content: () => {
      const card = document.createElement('div')
      card.className = 'card'
      render(html`
        <h2 id="modal-title" class="modal__title">Are you sure?</h2>
        <p class="modal__text">${texts.Confirm}</p>
        <div class="modal__buttons">
          <button type="button" class="button button--primary" @click=${() => this.#give('yes')}>Yes</button>
          <button type="button" class="button" @click=${() => this.#give('no')}>No</button>
        </div>
      `, card)
      return card
    },
  })

  constructor() {
    super()
    this.answer = 'none'
  }

  connectedCallback() {
    super.connectedCallback()
    void this.#question.open()
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    this.#question.destroy()
  }

  createRenderRoot() {
    return this
  }

  render() {
    return pageBehind(this.#question.open, `Your answer: ${this.answer}`)
  }

  #give(answer: string) {
    this.answer = answer
    void this.#question.close()
  }
})

customElements.define('modal-by-id', class extends LitElement {
  createRenderRoot() {
    return this
  }

  firstUpdated() {
    void modals.open('greeting')
  }

  render() {
    return html`
      ${pageBehind(() => modals.open('greeting'))}
      ${modal({ ...fades, look: 'card' }, { id: 'greeting', titleId: 'modal-title', title: 'By id', text: texts['By id'] })}
    `
  }
})
