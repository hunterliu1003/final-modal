import html from './demo.html?raw'
import '../confirm-modal/confirm-modal.css'
import './tour-dialog.css'

document.getElementById('app')!.innerHTML = html

const count = document.querySelector('main p')!
const stops = document.querySelector('ol')!
const noStops = document.querySelector<HTMLElement>('.tour-dialog > p')!
const button = document.querySelector('.tour-dialog__buttons button')!
const question = document.querySelector('final-modal')!

button.addEventListener('click', () => stops.hidden ? setEmpty(false) : question.show())

question.querySelector('.confirm__danger')!.addEventListener('click', () => {
  setEmpty(true)
  question.close()
})

function setEmpty(empty: boolean) {
  count.textContent = empty ? '0 stops' : '3 stops'
  stops.hidden = empty
  noStops.hidden = !empty
  button.textContent = empty ? 'Put them back' : 'Remove all stops'
}
