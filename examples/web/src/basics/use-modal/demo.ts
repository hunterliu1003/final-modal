import { createConfirmModal } from '../confirm-modal/confirm-modal'
import html from './demo.html?raw'

document.getElementById('app')!.innerHTML = html

const { open, close } = createConfirmModal({
  title: 'Cancel your visit?',
  text: 'Friday, May 14 at 11:00, two tickets.',
  yes: 'Cancel visit',
  no: 'Keep visit',
  onConfirm: () => close(),
})

document.querySelector('button')!.addEventListener('click', open)
