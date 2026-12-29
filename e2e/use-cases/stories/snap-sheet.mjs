export const phone = true
export const poster = 6.6

const FRAME = 1000 / 60
const ease = t => t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2

export default async function ({ page, wait, move }) {
  /** Real touches: a mouse moves the sheet by its header only, and the list with its wheel. */
  const client = await page.context().newCDPSession(page)
  const at = { x: 0, y: 0 }
  const send = type => client.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [at] })

  /** On the middle of an element, or on a point of it. */
  async function down(target, point) {
    const box = await target.boundingBox()
    at.x = box.x + (point?.x ?? box.width / 2)
    at.y = box.y + (point?.y ?? box.height / 2)
    await send('touchStart')
    await wait(90)
  }

  async function drag(distance, ms, curve = ease) {
    const from = { ...at }
    const frames = Math.round(ms / FRAME)
    for (let i = 1; i <= frames; i++) {
      const moved = distance * curve(i / frames)
      at.y = from.y + moved
      /** A thumb swings around its joint. */
      at.x = from.x + moved * 0.04
      await send('touchMove')
      await wait(FRAME)
    }
  }

  const up = () => send('touchEnd')

  async function tap(target, point) {
    await down(target, point)
    await up()
  }

  const sheet = page.getByRole('dialog')
  const heading = sheet.getByRole('heading', { level: 2 })

  await wait(500)
  await down(heading)
  await drag(-330, 480)
  await up()
  await wait(500)

  /** One gesture: up it goes, on into the list, and all the way back. */
  await down(sheet.getByRole('button', { name: /^Cypresses/ }))
  await drag(-560, 950)
  await wait(250)
  await drag(520, 850)
  await up()
  await wait(600)

  await tap(page.getByRole('button', { name: /^North Hall 1,/ }), { x: 34, y: 14 })
  await wait(850)
  await tap(sheet.getByRole('button', { name: /^Irises/ }))
  await wait(1400)

  await down(heading)
  await drag(150, 140, t => t * t)
  await up()
  await wait(1100)
  await tap(sheet.getByRole('button', { name: 'Back to the works' }))
  await wait(450)
  await tap(sheet.getByRole('button', { name: 'Show all works' }))
  /** The button no longer looks touched, and the clip ends as it began. */
  await move({ x: 195, y: 690 }, 100)
  await wait(400)
}
