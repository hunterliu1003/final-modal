import { confirm } from './confirm'
import html from './demo.html?raw'
import './your-list.css'

document.getElementById('app')!.innerHTML = html

const heading = document.querySelector('h1')!
const status = document.querySelector('[role="status"]')!
const list = document.querySelector('ul')!
const works = [...list.children]
const putBack = document.querySelector<HTMLElement>('main > button')!

for (const work of works) {
  work.querySelector('button')!.addEventListener('click', async () => {
    const title = work.querySelector('.work-title')!.textContent
    if (await confirm({
      title: `Remove ${title}?`,
      text: 'You can put it back at any time.',
      yes: 'Remove',
      no: 'Keep it',
      danger: true,
    })) {
      work.remove()
      changed(`${title} is off your list.`)
    }
    else {
      status.textContent = 'Your list stays as it is.'
    }
  })
}

putBack.addEventListener('click', () => {
  list.append(...works)
  changed('Everything is back on your list.')
})

/** The button that was pressed is gone after this, so the focus moves to the heading. */
function changed(news: string) {
  putBack.hidden = list.children.length === works.length
  status.textContent = news
  heading.focus()
}
