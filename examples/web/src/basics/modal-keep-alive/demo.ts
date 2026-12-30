import html from './demo.html?raw'
import './note.css'

document.getElementById('app')!.innerHTML = html

const status = document.querySelector('[role="status"]')!
const note = document.querySelector('final-modal')!
const form = document.querySelector('form')!

form.addEventListener('submit', async (event) => {
  event.preventDefault()
  status.textContent = 'Thank you. We read every note.'
  /** Opened again before it was gone, it keeps the text. */
  if (await note.close() === 'closed')
    form.reset()
})
