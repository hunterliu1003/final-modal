import type { HungWork } from './data'
import { artImage, artwork } from '../../art'
import { arrowStep } from '../../lib/arrow-step'
import { onDrag } from '../../lib/drag'
import { describePlace, gapsBeside, hanging, heightNear, kelvin, onWall, paints, scaleOf, showWork } from './data'
import html from './demo.html?raw'
import { makeWindow } from './windows'
import windowsHtml from './windows.html?raw'
import './demo.css'

document.getElementById('app')!.innerHTML = html + windowsHtml

const wall = document.querySelector<HTMLElement>('.plan__wall')!
const eyeLevel = wall.querySelector<HTMLElement>('.plan__eye-level')!
const list = wall.querySelector('ul')!
const gaps = wall.querySelectorAll<HTMLElement>('.plan__gap')
const template = document.querySelector('template')!
const openers = document.querySelectorAll<HTMLElement>('.plan__tools button')
const status = document.querySelector('[role="status"]')!

const position = document.querySelector<HTMLElement>('.position')!
const picture = position.querySelector('img')!
const title = position.querySelector('.work-title')!
const size = position.querySelector('.muted')!
const [left, height] = position.querySelectorAll('input')

const light = document.querySelector('.light')!
const [brightness, warmth] = light.querySelectorAll<HTMLInputElement>('[type="range"]')
const [lux, temperature, paintName] = light.querySelectorAll('.muted')
const notes = document.querySelector<HTMLTextAreaElement>('.notes')!

const works = [...hanging]
/** For each work: its lamp, and what is in the list. */
const elements = works.map(hangUp)
let selected = -1
let dragging = false
let moving = false
let rest = 0

document.querySelectorAll('final-modal').forEach((modal, i) => makeWindow(modal, openers[i]))
light.addEventListener('input', showLight)
position.addEventListener('change', ({ target }) => {
  const { name, value, valueAsNumber } = target as HTMLInputElement
  if (!value) {
    render()
    return
  }
  const { x, y }: HungWork = { ...works[selected], [name]: Math.round(valueAsNumber) }
  move(x, y)
  showWork(wall, works[selected])
})
/** Esc closes the window, and the browser would enter what is typed. */
position.addEventListener('keydown', ({ key }) => key === 'Escape' && render())
/** Behind the text that is there already, where somebody goes on writing. */
notes.selectionStart = notes.textLength

showLight()
select(works.findIndex(({ slug }) => slug === 'cypresses'))
showWork(wall, works[selected], 'instant')

function hangUp({ slug }: HungWork, index: number) {
  const [lamp, item] = document.importNode(template.content, true).children as HTMLCollectionOf<HTMLElement>
  const image = item.querySelector('img')!
  image.src = artImage(slug)
  image.alt = artwork(slug).title
  eyeLevel.before(lamp)
  list.append(item)

  const button = item.querySelector('button')!
  let from: HungWork
  button.addEventListener('click', () => select(index))
  button.addEventListener('keydown', (event) => {
    const step = arrowStep(event, 1)
    if (!step)
      return
    event.preventDefault()
    select(index)
    move(works[index].x + step.x, works[index].y - step.y)
    showWork(wall, works[index])
  })
  onDrag(button, {
    start({ event }) {
      /** A finger scrolls the wall, until it has selected a work. */
      if (event.pointerType === 'touch' && index !== selected)
        return false
      select(index)
      from = works[index]
      dragging = true
    },
    move({ x, y }) {
      const scale = scaleOf(wall)
      move(from.x + x / scale, heightNear(from.y, from.y - y / scale))
    },
    end() {
      dragging = false
      move(Math.round(works[index].x), Math.round(works[index].y))
    },
  })

  return [lamp, item]
}

function select(index: number) {
  if (index === selected)
    return
  selected = index
  const { slug } = works[selected]
  list.querySelectorAll('button').forEach((button, i) => button.ariaPressed = `${i === selected}`)
  picture.src = artImage(slug)
  title.textContent = artwork(slug).title
  size.textContent = artwork(slug).size
  render()
}

function move(x: number, y: number) {
  works[selected] = onWall(works[selected], x, y)
  moving = true
  clearTimeout(rest)
  if (!dragging)
    rest = window.setTimeout(comeToRest, 1200)
  render()
}

function comeToRest() {
  moving = false
  showGaps()
  const text = describePlace(works[selected], works)
  /** Only what is new: a screen reader says every change of a live region. */
  if (status.textContent !== text)
    status.textContent = text
}

function render() {
  works.forEach(({ x, y, width, height, mat }, i) => {
    for (const { style } of elements[i])
      style.cssText = `--x: ${x}; --y: ${y}; --w: ${width}; --h: ${height}; --mat: ${mat}`
  })
  wall.classList.toggle('plan__wall--dragging', dragging)
  showGaps()
  left.value = `${Math.round(works[selected].x)}`
  height.value = `${Math.round(works[selected].y)}`
}

/** Shown while a work moves: how far it is from its neighbors, and where the middle of a picture usually hangs. */
function showGaps() {
  eyeLevel.hidden = !moving
  gapsBeside(works[selected], works).forEach(({ x, width }, i) => {
    gaps[i].hidden = !moving
    gaps[i].style.cssText = `--x: ${x}; --y: ${works[selected].y}; --w: ${width}`
    gaps[i].firstElementChild!.textContent = moving ? `${Math.round(width)} cm` : ''
  })
}

function showLight() {
  const checked = light.querySelector<HTMLInputElement>('[name="paint"]:checked')!
  const paint = paints.find(({ name }) => name === checked.value)!
  wall.style.cssText = `--paint: ${paint.color}; --paint-lit: ${paint.lit}; --lux: ${brightness.value}; --warmth: ${warmth.value}`
  lux.textContent = brightness.ariaValueText = `${brightness.value} lux`
  temperature.textContent = warmth.ariaValueText = `${kelvin(warmth.valueAsNumber)} K`
  paintName.textContent = paint.name
}
