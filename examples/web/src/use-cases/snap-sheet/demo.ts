import type { Artwork } from '../../art'
import { describe, focusOn, stops } from './data'
import html from './demo.html?raw'
import { makeFloorPlan } from './floor-plan'
import { makeSnapSheet } from './snap-sheet'
import { makeWorks } from './works'
import worksHtml from './works.html?raw'
import './demo.css'

document.getElementById('app')!.innerHTML = html + worksHtml

const page = document.querySelector<HTMLElement>('.museum__page')!
const plan = page.querySelector<HTMLElement>('.plan')!
const opener = page.querySelector<HTMLElement>('.museum__open')!
const modal = document.querySelector('final-modal')!
const heading = modal.querySelector('h2')!
const line = heading.nextElementSibling!
const backButton = modal.querySelector('.icon-button')!

let room: string | undefined
let work: Artwork | undefined

const floorPlan = makeFloorPlan(plan, { onRoom: showRoom, onWork: showWork })
const works = makeWorks(modal.querySelector('.sheet__list')!, { onChoose: showWork })
const sheet = makeSnapSheet(modal, {
  stops,
  /** On a wide screen it stands beside the plan, and there is room for more of it. */
  stop: matchMedia('(min-width: 48rem)').matches ? 1 : 0,
  onMove({ height, cover }) {
    page.style.setProperty('--sheet', `${height}px`)
    page.style.setProperty('--cover', `${cover}`)
    /** On a phone the highest stop leaves nothing of the plan to use. */
    page.inert = modal.open && cover >= 1
  },
})
render()

opener.addEventListener('click', showSheet)
backButton.addEventListener('click', back)
page.addEventListener('keydown', onKeydown)
modal.addEventListener('keydown', onKeydown)
modal.addEventListener('openchange', () => {
  opener.hidden = modal.open
  if (!modal.open)
    page.inert = false
  moveFocus()
})

function onKeydown({ key }: KeyboardEvent) {
  if (key === 'Escape' && modal.open)
    back()
}

/** Next to as much of the plan as it needs. */
function showSheet() {
  sheet.setStop(1)
  modal.show()
}

function showRoom(name: string) {
  showSheet()
  show(name === room && !work ? undefined : name)
}

function showWork(next: Artwork) {
  if (!modal.open || page.inert || sheet.stop === 0)
    showSheet()
  /** The list to go back to has it, too. */
  show(room && next.room, next)
}

function back() {
  if (work)
    show(room)
  else if (room)
    show()
  else
    modal.close()
}

function show(nextRoom?: string, nextWork?: Artwork) {
  if (nextRoom === room && nextWork === work)
    return
  const left = work
  room = nextRoom
  work = nextWork
  render()
  moveFocus(left)
}

function render() {
  const header = describe(room, work)
  write(heading, header.title)
  write(line, header.line)
  heading.classList.toggle('work-title', !!work)
  backButton.ariaLabel = header.back
  works.show(room, work)
  floorPlan.show(work?.room ?? room, work)
}

/** Only what is new: a screen reader says every change of a live region. */
function write(element: Element, text: string) {
  if (element.textContent !== text)
    element.textContent = text
}

/** The focus goes along with what the sheet shows, unless it is on the plan. */
function moveFocus(left?: Artwork) {
  const focused = document.activeElement!
  if (plan.contains(focused))
    return
  const row = left && !work && document.getElementById(`work-${left.slug}`)
  if (!modal.open)
    focusOn(opener)
  else if (row)
    focusOn(row)
  /** What has just been hidden keeps the focus until the next frame. */
  else if (!modal.contains(focused) || focused.closest('[hidden]'))
    focusOn(heading)
}
