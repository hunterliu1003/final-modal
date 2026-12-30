import { html } from 'lit'
import { page } from '../../shared/texts'

export function pageBehind(open: () => void, status?: string) {
  return html`
    <main class="page">
      <h1 class="page__title">${page.title}</h1>
      <p class="muted">${page.text}</p>
      <div class="page__bar">
        <button type="button" class="button button--primary" @click=${open}>Open</button>
        <p role="status">${status}</p>
      </div>
      ${page.rows.map(row => html`
        <label class="page__row">
          <input type="checkbox">
          ${row}
        </label>
      `)}
    </main>
  `
}
