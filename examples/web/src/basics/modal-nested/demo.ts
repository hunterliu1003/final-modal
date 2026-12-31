import type { FinalModalElement } from '@final-modal/web'
import { modals } from '@final-modal/web'
import html from './demo.html?raw'
import '../confirm-modal/confirm-modal.css'
import './pick-a-time.css'

document.getElementById('app')!.innerHTML = html

const text = document.querySelector('main p')!
const times = document.querySelector('fieldset')!
const groupButton = document.querySelector('.time__buttons button')!
const groupRate = document.querySelector<FinalModalElement>('#group-rate')!
let group = false

times.addEventListener('change', render)

groupButton.addEventListener('click', () => {
  if (group) {
    group = false
    render()
  }
  else {
    groupRate.show()
  }
})

groupRate.querySelector('.button--primary')!.addEventListener('click', () => {
  group = true
  render()
  modals.closeAll()
})

function render() {
  const { value } = times.querySelector<HTMLInputElement>(':checked')!
  text.textContent = `You come at ${value}${group ? ', with a group' : ''}.`
  groupButton.textContent = group ? 'Drop the group rate' : 'Coming as a group?'
}
