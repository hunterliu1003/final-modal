import type { Artwork } from '../../art'
import { artImage } from '../../art'
import { count, worksIn } from './data'
import { depthOf, drawing, places, rooms, spotOf, viewBox, wayTo } from './plan'

interface FloorPlanOptions {
  onRoom: (name: string) => void
  onWork: (work: Artwork) => void
}

/** Draws the plan, with a button for each room and each work. */
export function makeFloorPlan(plan: HTMLElement, { onRoom, onWork }: FloorPlanOptions) {
  const svg = plan.querySelector('svg')!
  const [wayTemplate, placeTemplate, roomTemplate, spotTemplate] = plan.querySelectorAll('template')
  const roomButtons = new Map<string, HTMLElement>()
  const spots = new Map<Artwork, HTMLElement>()
  let way: Element | undefined
  let shown: Artwork | undefined

  svg.setAttribute('viewBox', viewBox)
  for (const [part, d] of Object.entries(drawing)) {
    const path = document.createElementNS(svg.namespaceURI, 'path')
    path.setAttribute('class', `plan__${part}`)
    path.setAttribute('d', d)
    svg.append(path)
  }
  for (const { name, x, y } of places) {
    const place = add(placeTemplate)
    place.textContent = name
    place.style.cssText = `--x: ${x}; --y: ${y}`
  }
  /** Each room comes right before its works: that is the way of the Tab key. */
  for (const room of rooms) {
    addRoom(room)
    worksIn(room.name).forEach(addSpot)
  }

  function add(template: HTMLTemplateElement) {
    const element = document.importNode(template.content, true).firstElementChild as HTMLElement
    plan.append(element)
    return element
  }

  function addRoom({ name, x, y, width, height }: typeof rooms[number]) {
    const button = add(roomTemplate)
    button.textContent = name
    button.ariaLabel = `${name}, ${count(worksIn(name))}`
    button.style.cssText = `--x: ${x}; --y: ${y}; --width: ${width}; --height: ${height}`
    button.addEventListener('click', () => onRoom(name))
    roomButtons.set(name, button)
  }

  function addSpot(work: Artwork) {
    const spot = add(spotTemplate)
    const image = spot.querySelector('img')!
    const [x, y] = spotOf(work.slug)
    image.src = artImage(work.slug)
    image.style.background = work.color
    spot.ariaLabel = `${work.title}, ${work.artist}`
    spot.style.cssText = `--x: ${x}; --y: ${y}`
    spot.addEventListener('click', () => onWork(work))
    spots.set(work, spot)
  }

  return {
    show(room?: string, work?: Artwork) {
      plan.style.setProperty('--focus', `${room ? depthOf(room) : 0}`)
      roomButtons.forEach((button, name) => button.ariaPressed = `${name === room}`)
      spots.forEach((spot, other) => spot.ariaCurrent = `${other === work}`)
      if (work === shown)
        return
      shown = work
      way?.remove()
      if (!work)
        return
      /** A new one, so that it is drawn from the entrance again. */
      way = document.importNode(wayTemplate.content, true).firstElementChild!
      way.setAttribute('viewBox', viewBox)
      way.querySelectorAll('path').forEach(path => path.setAttribute('d', wayTo(work.slug, work.room)))
      svg.after(way)
    },
  }
}
