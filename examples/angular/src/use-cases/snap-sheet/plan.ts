type Point = [x: number, y: number]

export interface Room {
  name: string
  /** The rooms on the way from the entrance to this one. */
  through: string[]
  x: number
  y: number
  width: number
  height: number
}

/** The part of the drawing that holds the building. The garden around it goes on for as far as the screen does. */
export const viewBox = '0 -14 360 420'

export const rooms: Room[] = [
  { name: 'North Hall 1', through: ['Atrium'], x: 15, y: 85, width: 99, height: 99 },
  { name: 'North Hall 2', through: ['Atrium', 'North Hall 3'], x: 15, y: 5, width: 99, height: 77 },
  { name: 'North Hall 3', through: ['Atrium'], x: 117, y: -7, width: 126, height: 89 },
  { name: 'North Hall 4', through: ['Atrium', 'North Hall 3'], x: 246, y: 5, width: 99, height: 75 },
  { name: 'North Hall 5', through: ['Atrium'], x: 246, y: 83, width: 99, height: 64 },
  { name: 'East Wing 1', through: ['Atrium'], x: 246, y: 152, width: 109, height: 63 },
  { name: 'East Wing 2', through: [], x: 246, y: 218, width: 109, height: 108 },
  { name: 'West Wing 1', through: ['Atrium'], x: 5, y: 189, width: 109, height: 59 },
  { name: 'West Wing 3', through: [], x: 5, y: 266, width: 109, height: 60 },
]

/** How far down the building the middle of a room is, from 0 to 1. */
export function depthOf(name: string) {
  const { y, height } = rooms.find(room => room.name === name)!
  return (y + height / 2) / 331
}

/** The names of what is not a room with works. */
export const places = [
  { name: 'Atrium', x: 180, y: 171 },
  { name: 'Entrance', x: 180, y: 376 },
  { name: 'Café', x: 60, y: 364 },
  { name: 'Shop', x: 302, y: 356 },
]

/** The turns on the way from the entrance to each room: beside the trees of the atrium, not through them. */
const west: Point[] = [[180, 240], [140, 240]]
const east: Point[] = [[180, 240], [220, 240]]
const toRoom: Record<string, Point[]> = {
  'North Hall 1': [...west, [140, 130]],
  'North Hall 2': [...west, [140, 97], [180, 97], [180, 34]],
  'North Hall 3': [...west, [140, 97], [180, 97]],
  'North Hall 4': [...east, [220, 97], [180, 97], [180, 56]],
  'North Hall 5': [...east, [220, 125]],
  'East Wing 1': [...east, [220, 192]],
  'East Wing 2': [[180, 303]],
  'West Wing 1': [[180, 238]],
  'West Wing 3': [[180, 305]],
}

/** The rest of the way, up to where each work hangs. */
const toWork: Record<string, Point[]> = {
  'wheat-field-with-cypresses': [[91, 130], [91, 162]],
  'irises': [[36, 130]],
  'cypresses': [[53, 130], [53, 163]],
  'still-life-with-apples': [[37, 34], [37, 61]],
  'chariot-of-apollo': [[90, 34], [90, 61]],
  'dance-class': [[180, 30], [216, 30]],
  'young-woman-with-a-water-pitcher': [[318, 56]],
  'harvesters': [[318, 125]],
  'irises-at-yatsuhashi': [[328, 192]],
  'great-wave': [[274, 303], [274, 268]],
  'sudden-shower': [[301, 303], [301, 260], [328, 260]],
  'ejiri': [[328, 303]],
  'unicorn': [[90, 238], [90, 227]],
  'hippo': [[90, 305]],
}

export const spotOf = (slug: string) => toWork[slug]!.at(-1)!

/** The way from the entrance to a work, as the data of a path. */
export const wayTo = (slug: string, room: string) => rounded([[180, 352], ...toRoom[room]!, ...toWork[slug]!], 9)

/** A line through the points that takes its corners in a curve. */
function rounded(points: Point[], radius: number) {
  const toward = ([x, y]: Point, [toX, toY]: Point) => {
    const length = Math.hypot(toX - x, toY - y)
    const step = Math.min(radius, length / 2)
    return `${x + (toX - x) / length * step} ${y + (toY - y) / length * step}`
  }
  const corners = points.slice(1, -1).map((corner, index) =>
    `L${toward(corner, points[index]!)}Q${corner.join(' ')} ${toward(corner, points[index + 2]!)}`)
  return `M${points[0]!.join(' ')}${corners.join('')}L${points.at(-1)!.join(' ')}`
}

const box = (x: number, y: number, width: number, height: number) => `M${x} ${y}h${width}v${height}h${-width}z`
const oval = (x: number, y: number, rx: number, ry = rx) => `M${x - rx} ${y}a${rx} ${ry} 0 1 1 ${rx * 2} 0a${rx} ${ry} 0 1 1 ${-rx * 2} 0z`

function lines(count: number, x: number, y: number, gap: number, length: number) {
  return Array.from({ length: count }, (_, index) => `M${x + index * gap} ${y}v${length}`).join('')
}

type Tree = [x: number, y: number, radius: number]

/** Trees along an oval around the museum. */
function promenade(count: number, rx: number, ry: number) {
  return Array.from({ length: count }, (_, index): Tree => {
    const angle = (index + 0.5) / count * 2 * Math.PI
    /** The last digits of a sine are not the same on every server and in every browser. */
    const [x, y] = [180 + rx * Math.sin(angle), 165 + ry * Math.cos(angle)].map(value => Math.round(value * 10) / 10)
    return [x!, y!, 9]
  })
}

const groves: Tree[][] = [
  [[-178, 66, 13], [-206, 84, 10], [-190, 104, 8], [-232, 58, 8]],
  [[-164, 262, 10], [-190, 280, 14], [-216, 256, 9], [-176, 306, 8]],
  [[-292, 208, 12], [-320, 194, 9], [-306, 234, 8]],
  [[536, 48, 12], [562, 66, 9], [544, 82, 8], [588, 40, 14]],
  [[532, 268, 9], [558, 252, 13], [580, 280, 10], [548, 300, 7]],
  [[668, 208, 12], [694, 194, 9]],
  [[-72, -196, 13], [-98, -176, 9], [-60, -224, 8], [-118, -214, 11]],
  [[430, -190, 12], [458, -208, 9], [452, -172, 8], [490, -196, 13]],
  [[-70, 532, 12], [-98, 516, 9], [-88, 556, 8], [-126, 540, 13]],
  [[436, 528, 13], [462, 546, 9], [470, 514, 8], [500, 536, 11]],
  [[42, -300, 12], [70, -318, 9], [30, -330, 8]],
  [[300, -312, 13], [326, -296, 9], [340, -326, 8]],
  [[58, 612, 9], [84, 632, 13], [50, 646, 8]],
  [[292, 624, 12], [318, 606, 8], [326, 640, 10]],
]
const park = [...promenade(60, 262, 312), ...promenade(68, 308, 358), ...groves.flat()]
const courtyard: Tree[] = [[180, 124, 14], [180, 218, 14]]

const walls = `M10 0H112V-12H248V0H350V147H360V331H0V184H10z${oval(60, 364, 37)}${box(259, 326, 86, 60)}`

/** The parts of the drawing, from the ground up. Each has a class of its own. */
export const drawing = {
  paths: `${oval(180, 165, 285, 335)}M180 400V1260M180 -170V-920M-105 165H-760M465 165H1120`,
  plaza: 'M112 344h136v14c0 26 -34 44 -50 62h-36c-16 -18 -50 -36 -50 -62z',
  terrace: walls,
  water: 'M112 -92C112 -116 146 -118 180 -112S262 -124 268 -96S236 -58 196 -64S112 -66 112 -92z',
  ripples: 'M136 -94q7 -5 14 0t14 0M196 -84q7 -5 14 0t14 0M214 -102q7 -5 14 0t14 0',
  shadows: walls + park.map(tree => oval(...tree)).join(''),
  walls,
  floor: [
    ...rooms.map(({ x, y, width, height }) => box(x, y, width, height)),
    box(117, 85, 126, 172),
    box(117, 260, 126, 66),
    box(5, 251, 109, 12),
    oval(60, 364, 33),
    box(263, 331, 78, 51),
    /** The doorways. */
    box(162, 325, 36, 6.4),
    box(152, 256, 56, 5),
    box(164, 81, 32, 5),
    box(113, 118, 5, 24),
    box(242, 118, 5, 24),
    box(113, 226, 5, 22),
    box(242, 183, 5, 24),
    box(113, 22, 5, 24),
    box(242, 44, 5, 24),
    box(52, 81, 24, 5),
    box(290, 79, 24, 5),
    box(290, 214, 24, 5),
    box(113, 295, 5, 24),
    box(242, 290, 5, 24),
    'M92 355H96.2A37.3 37.3 0 0 1 96.2 373H92z',
    box(258.6, 347, 5.4, 20),
  ].join(''),
  windows: 'M34 2.5h20M74 2.5h20M136 -9.5h24M200 -9.5h24M266 2.5h20M306 2.5h20M12.5 24v20M12.5 104v20M12.5 146v20M347.5 24v20M347.5 104v20M2.5 206v20M2.5 286v20M357.5 172v20M357.5 236v24M357.5 284v24M284 384h36',
  /** A closed passage, the stairs and the steps. */
  lines: `${lines(18, 11, 251, 6, 12)}${lines(8, 121, 261, 4, 16)}${lines(8, 211, 261, 4, 16)}M150 336.5h60M146 341.5h68M142 346.5h76`,
  columns: [98, 119, 141, 162, 184, 206, 227, 249].map(y => oval(129, y, 2) + oval(231, y, 2)).join(''),
  tables: ([[86, 407], [60, 413], [34, 407], [16, 390], [9, 364]] as Point[]).map(([x, y]) => oval(x, y, 3.4)).join(''),
  trees: [...park, ...courtyard].map(tree => oval(...tree)).join(''),
  light: [...park, ...courtyard].map(([x, y, radius]) => oval(x - radius * 0.2, y - radius * 0.24, radius * 0.62)).join(''),
}
