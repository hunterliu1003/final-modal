import type { Artwork } from '../../art'
import type { SheetStop } from './sheet'
import { artworks } from '../../art'
import { rooms } from './plan'

export const stops: SheetStop[] = [
  { label: 'Title only', height: 'header' },
  { label: 'Half height', height: 0.5 },
  { label: 'Full height', height: 0.9 },
]

export const worksIn = (room: string) => artworks.filter(work => work.room === room)

export const count = (works: Artwork[]) => works.length === 1 ? '1 work' : `${works.length} works`

/** The works by room, in the order of the plan. */
export const collection = rooms.map(({ name }) => ({ room: name, works: worksIn(name) }))

/** What the header of the sheet says, and where its button leads. */
export function describe(room: string | undefined, work: Artwork | undefined) {
  if (work)
    return { title: work.title, line: `${work.artist}, ${work.date}`, back: 'Back to the works' }
  if (room)
    return { title: room, line: count(worksIn(room)), back: 'Show all works' }
  return { title: 'On view', line: `${count(artworks)} in ${rooms.length} rooms`, back: 'Close' }
}

/** Only the list scrolls to it. In Safari, `focus()` would scroll the page around a frame, too. */
export function focusOn(element: HTMLElement) {
  element.focus({ preventScroll: true })
  const list = element.closest('.sheet__list')
  if (list) {
    const { top, height } = list.getBoundingClientRect()
    list.scrollTop += element.getBoundingClientRect().top - top - height / 2
  }
}
