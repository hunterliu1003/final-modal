import html from './demo.html?raw'
import './hours-dialog.css'

document.getElementById('app')!.innerHTML = html

const status = document.querySelector('[role="status"]')!
const dialog = document.querySelector('dialog')!

dialog.addEventListener('close', () => {
  if (dialog.returnValue)
    status.textContent = dialog.returnValue === 'yes' ? 'We remind you 30 minutes before we close.' : 'We are open six days a week.'
  /** The browser keeps it, also when Esc closes the dialog the next time. */
  dialog.returnValue = ''
})
