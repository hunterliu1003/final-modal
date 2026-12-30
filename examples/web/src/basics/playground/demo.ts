import { createModal } from '@final-modal/web'
import html from './demo.html?raw'
import './playground.css'

document.getElementById('app')!.innerHTML = html

const opener = document.querySelector('main button')!
const modal = document.querySelector('final-modal')!
const form = document.querySelector('form')!
const [reset, openAnother] = form.querySelectorAll('button')
const banner = document.querySelector<HTMLElement>('.options__banner')!

const another = createModal({
  content: document.querySelector('template')!,
  attributes: { 'id': 'another', 'class': 'options', 'aria-labelledby': 'another-title' },
  overlayTransition: 'vfm-fade',
  contentTransition: 'vfm-fade',
})

modal.addEventListener('openchange', ({ detail }) => {
  opener.textContent = detail.open ? 'Close the modal' : 'Open the modal'
})
openAnother.addEventListener('click', another.open)
form.addEventListener('change', setOptions)
reset.addEventListener('click', () => {
  form.reset()
  setOptions()
})

/** Each field is called like its attribute. The one of an option that is on by default turns it off. */
function setOptions() {
  for (const { type, name, checked, value } of form.querySelectorAll<HTMLInputElement>('[name]')) {
    if (type === 'checkbox')
      modal.toggleAttribute(name, checked !== name.startsWith('no-'))
    else
      modal.setAttribute(name, value)
  }
  banner.hidden = !modal.showSwipeBanner
}
