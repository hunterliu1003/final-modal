import html from './demo.html?raw'
import { makeMovable } from './movable'
import './notes-window.css'

document.getElementById('app')!.innerHTML = html

const works = [
  { title: 'Irises at Yatsuhashi', image: 'art/irises-at-yatsuhashi-1400.webp' },
  { title: 'Wheat Field with Cypresses', image: 'art/wheat-field-with-cypresses-1400.webp' },
  { title: 'The Harvesters', image: 'art/harvesters-1400.webp' },
]
let index = 0

const picture = document.querySelector('img')!
const heading = document.querySelector('h1')!
const [opener, next] = document.querySelectorAll('button')
const notes = document.querySelector('final-modal')!
const content = document.querySelector<HTMLElement>('.notes__content')!
const bar = document.querySelector<HTMLElement>('.notes__bar')!

next.addEventListener('click', () => {
  index = (index + 1) % works.length
  picture.src = works[index].image
  heading.textContent = works[index].title
})

notes.addEventListener('openchange', ({ detail }) => opener.ariaPressed = `${detail.open}`)
/** Without a focus trap, the focus is yours to give back. */
notes.addEventListener('closed', () => opener.focus())

makeMovable(bar, ({ x, y }) => {
  content.style.setProperty('--x', `${x}px`)
  content.style.setProperty('--y', `${y}px`)
})
