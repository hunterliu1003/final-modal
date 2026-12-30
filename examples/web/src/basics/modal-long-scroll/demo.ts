import html from './demo.html?raw'
import './visitor-rules.css'

document.getElementById('app')!.innerHTML = html

const modal = document.querySelector('final-modal')!
const text = document.querySelector('.rules__text')!

/** The text stays in the page, and would be where somebody has scrolled it the last time. */
modal.addEventListener('beforeopen', () => {
  if (modal.status === 'closed')
    requestAnimationFrame(() => text.scrollTop = 0)
})
