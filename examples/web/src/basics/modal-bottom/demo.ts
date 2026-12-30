import html from './demo.html?raw'
import { works } from './works'
import './filter-sheet.css'

document.getElementById('app')!.innerHTML = html

const heading = document.querySelector('h1')!
const text = document.querySelector('main p')!
const sheet = document.querySelector('final-modal')!
const done = sheet.querySelector('button')!

sheet.addEventListener('change', () => {
  const [period, place] = [...sheet.querySelectorAll<HTMLInputElement>(':checked')].map(({ value }) => value)
  const { length } = works.filter(work => (!period || work.period === period) && (!place || work.place === place))
  const found = length === 1 ? '1 work' : `${length} works`
  heading.textContent = found
  text.textContent = `${period || 'Any time'}, ${place || 'anywhere'}`
  done.textContent = `Show ${found}`
})
