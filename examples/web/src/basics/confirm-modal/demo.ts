import { createConfirmModal } from './confirm-modal'
import html from './demo.html?raw'

document.getElementById('app')!.innerHTML = html

const status = document.querySelector('[role="status"]')!
const button = document.querySelector('button')!
let cancelled = false

const { open, close } = createConfirmModal({
  title: 'Cancel your visit?',
  text: 'Friday, May 14 at 11:00, two tickets. You get your money back.',
  yes: 'Cancel visit',
  no: 'Keep visit',
  danger: true,
  onConfirm() {
    setCancelled(true)
    close()
  },
})

button.addEventListener('click', () => cancelled ? setCancelled(false) : open())

function setCancelled(value: boolean) {
  cancelled = value
  status.textContent = cancelled ? 'It is cancelled. Your money is on its way.' : 'Friday, May 14 at 11:00, two tickets'
  button.textContent = cancelled ? 'Book it again' : 'Cancel visit'
}
