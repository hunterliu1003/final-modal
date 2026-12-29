import { basics } from './basics'
import { examples } from './examples'
import '@final-modal/web/define'
import '@final-modal/web/style.css'
import '@fontsource-variable/hanken-grotesk'
import '@fontsource-variable/newsreader/standard-italic.css'
import './theme.css'
import './icons.css'

const demos = import.meta.glob(['./use-cases/*/demo.ts', './basics/*/demo.ts'])
const slug = new URLSearchParams(location.search).get('example')
const load = demos[`./use-cases/${slug}/demo.ts`] ?? demos[`./basics/${slug}/demo.ts`]

if (load) {
  void load()
}
else {
  document.getElementById('app')!.innerHTML = `
    <main class="index">
      <h1>Final Modal as custom elements</h1>
      <ul>
        ${[...examples, ...basics].map(({ slug, title, description }) => `
          <li>
            <a href="?example=${slug}">
              <strong>${title}</strong>
              <span class="muted">${description}</span>
            </a>
          </li>
        `).join('')}
      </ul>
    </main>
  `
}
