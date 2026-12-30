import html from './demo.html?raw'
import '../confirm-modal/confirm-modal.css'

document.getElementById('app')!.innerHTML = html

const modal = document.querySelector('final-modal')!
const [opener, keep, cancel] = document.querySelectorAll('button')

opener.addEventListener('click', () => modal.open = true)
keep.addEventListener('click', () => modal.open = false)
cancel.addEventListener('click', () => modal.open = false)
