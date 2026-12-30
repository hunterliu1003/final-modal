import { artwork } from '../../art'

/** Everything on the wall is in centimeters, from its left end and from the floor. */
const WALL_WIDTH = 560
/** Nothing hangs higher. */
const LAMPS = 225
/** Where most museums hang the middle of a picture. */
const EYE_LEVEL = 150
const FRAME = 2

export interface HungWork {
  slug: string
  /** To the left edge of its frame. */
  x: number
  /** To its middle. */
  y: number
  /** With its frame. */
  width: number
  height: number
  /** The board around a print, inside its frame. */
  mat: number
}

function hang(slug: string, x: number, y = EYE_LEVEL, mat = 0): HungWork {
  const [height, width] = artwork(slug).size.match(/[\d.]+/g)!.map(size => Number(size) + 2 * (mat + FRAME))
  return { slug, x, y, width: width!, height: height!, mat }
}

export const hanging = [
  hang('wheat-field-with-cypresses', 33),
  hang('great-wave', 164, 179, 5),
  hang('ejiri', 164, 121, 5),
  hang('cypresses', 249),
  hang('sudden-shower', 360, EYE_LEVEL, 5),
  hang('irises', 431),
]

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

/** The nearest place on the wall. */
export function onWall(work: HungWork, x: number, y: number): HungWork {
  const { width, height } = work
  return { ...work, x: clamp(x, 0, WALL_WIDTH - width), y: clamp(y, height / 2, LAMPS - height / 2) }
}

/** A hand is not that steady: a work stays at its height, or gets to eye level, until it is dragged well away from there. */
export function heightNear(start: number, y: number) {
  return [start, EYE_LEVEL].find(height => Math.abs(height - y) < 3) ?? y
}

/** The free wall on both sides of a work, up to its neighbors or the ends of the wall. */
export function gapsBeside(work: HungWork, works: HungWork[]) {
  const middle = work.x + work.width / 2
  const beside = works.filter(({ slug, y, height }) => slug !== work.slug && Math.abs(y - work.y) < (height + work.height) / 2)
  const before = beside.filter(({ x, width }) => x + width / 2 < middle).map(({ x, width }) => x + width)
  const after = beside.filter(({ x, width }) => x + width / 2 >= middle).map(({ x }) => x)
  const start = Math.max(0, ...before)
  const end = work.x + work.width
  return [
    { side: 'left', x: start, width: Math.max(0, work.x - start) },
    { side: 'right', x: end, width: Math.max(0, Math.min(WALL_WIDTH, ...after) - end) },
  ]
}

/** For those who do not see where it hangs. */
export function describePlace(work: HungWork, works: HungWork[]) {
  const [left, right] = gapsBeside(work, works).map(({ width }) => Math.round(width))
  return `${artwork(work.slug).title}: ${left} cm free on the left, ${right} cm on the right, center at ${Math.round(work.y)} cm`
}

/** How many pixels a centimeter has on the screen. */
export function scaleOf(wall: HTMLElement) {
  return wall.offsetWidth / WALL_WIDTH
}

/** Scrolls to a work, where the wall is wider than the screen. */
export function showWork(wall: HTMLElement, { x, width }: HungWork, behavior?: ScrollBehavior) {
  const stage = wall.parentElement!
  stage.scrollTo({ left: (x + width / 2) * scaleOf(wall) - stage.clientWidth / 2, behavior })
}

/** The colors of the wall, and what a lamp makes of them. */
export const paints = [
  { name: 'Chalk', color: '#ece7dc', lit: '#fffaf1' },
  { name: 'Sage', color: '#98a38c', lit: '#c4ceb5' },
  { name: 'Prussian blue', color: '#2b4a60', lit: '#55829f' },
  { name: 'Madder', color: '#8a3b32', lit: '#c56453' },
]

/** Of light that is `warmth` percent warm, from daylight to that of a light bulb. */
export function kelvin(warmth: number) {
  return Math.round((5000 - 23 * warmth) / 100) * 100
}

export const tools = [
  { id: 'position', title: 'Position', icon: 'move' },
  { id: 'light', title: 'Light', icon: 'sun' },
  { id: 'notes', title: 'Notes', icon: 'sticky-note' },
] as const

/** Three of them have room beside each other. */
const WIDTH = 'min(18.5rem, 32cqw)'

export const windows = {
  position: {
    start: { left: '1cqw', top: '100cqh', width: WIDTH },
    min: { width: '14rem', height: '14.875rem' },
  },
  light: {
    start: { left: `calc(99cqw - ${WIDTH})`, top: '100cqh', width: WIDTH },
    min: { width: '12rem', height: '13rem' },
  },
  notes: {
    start: { left: `calc(50cqw - ${WIDTH} / 2)`, top: '100cqh', width: WIDTH, height: '11.5rem' },
    min: { width: '12rem', height: '8rem' },
  },
}
