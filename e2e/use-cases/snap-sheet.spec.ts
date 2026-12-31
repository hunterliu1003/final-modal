import type { Locator, Page } from '@playwright/test'
import { expect, expectAccessible, press, rest, test, touch, visit } from './support'

/** The page, or a frame in it. */
type App = Pick<Page, 'getByRole'>
const plan = (app: App) => app.getByRole('group', { name: 'Floor plan' })
const sheet = (app: App) => app.getByRole('dialog', { name: 'Works' })
const handle = (app: App) => sheet(app).getByRole('slider', { name: 'Height' })
const heading = (app: App) => sheet(app).getByRole('heading', { level: 2 })
const row = (app: App, title: RegExp) => sheet(app).getByRole('button', { name: title })
/** Goes one step back, and closes the sheet when there is none. */
const back = (app: App, name: string) => sheet(app).getByRole('button', { name })
const opener = (app: App) => app.getByRole('button', { name: 'Show the works' })
/** Of a room, which has its works on top of it: where its name is. */
const nameOf = { position: { x: 20, y: 14 } }

const top = async (element: Locator) => (await element.boundingBox())!.y
const expectStop = (page: Page, name: string) => expect(handle(page)).toHaveAttribute('aria-valuetext', name)

/** Until the sheet, which a script moves, is where it goes. */
const arrived = (page: Page) => rest(handle(page))

/** From here on, the time of the page moves by hand: a busy machine would skip what happens in between, and a finger cannot aim at what moves. */
async function stopClock(page: Page) {
  await page.clock.install()
  await page.clock.pauseAt(Date.now() + 60_000)
}

/** Pulls the sheet up by its list in one gesture that ends in a flick, and stops the time while the list glides on. */
async function flickList(page: Page) {
  const work = row(page, /^Cypresses/)
  await handle(page).press('ArrowUp')
  await arrived(page)
  await stopClock(page)
  const finger = await touch(page, work)
  await finger.move(0, -400, 3)
  /** The page measures the speed with its own clock. */
  for (let i = 0; i < 5; i++) {
    await page.clock.runFor(16)
    await finger.move(0, -12)
  }
  const released = await top(work)
  await finger.up({ moving: true })
  await expect.poll(async () => {
    await page.clock.runFor(16)
    return top(work)
  }, { intervals: [16] }).toBeLessThan(released - 100)
  await expectStop(page, 'Full height')
}

test.beforeEach(({ page }) => visit(page, 'snap-sheet'))

test('follows a finger, and comes to rest where its place and its speed lead', { tag: '@phone' }, async ({ page }) => {
  await expectStop(page, 'Title only')
  const finger = await touch(page, heading(page))
  await finger.move(0, -20)
  const from = await top(handle(page))
  await finger.move(0, -190)
  expect(await top(handle(page))).toBeCloseTo(from - 190, 0)
  await finger.move(0, 30)
  expect(await top(handle(page))).toBeCloseTo(from - 160, 0)
  await finger.up()
  await expectStop(page, 'Half height')
  await arrived(page)

  const flick = await touch(page, heading(page))
  await flick.move(0, 40, 0.5)
  await flick.up({ moving: true })
  await expectStop(page, 'Title only')
  await arrived(page)

  const skip = await touch(page, heading(page))
  await skip.move(0, -200, 3)
  await skip.up({ moving: true })
  await expectStop(page, 'Full height')
  await arrived(page)

  const highest = await top(handle(page))
  const last = row(page, /^Hippopotamus/)
  await last.focus()
  const beyond = await touch(page, last)
  await beyond.move(0, 20)
  const held = await top(last) - beyond.at.y
  await beyond.move(0, -140)
  expect(await top(handle(page))).toBeLessThan(highest - 15)
  expect(await top(handle(page))).toBeGreaterThan(highest - 60)
  /** On the way back, the list comes before the sheet. */
  await beyond.move(0, 220)
  expect(await top(handle(page))).toBeCloseTo(highest, 0)
  expect(await top(last) - beyond.at.y).toBeCloseTo(held, 0)
  await beyond.move(0, -220)
  await beyond.up()
  await arrived(page)
  expect(await top(handle(page))).toBeCloseTo(highest, 0)
})

test('goes from moving the sheet to scrolling the list and back in one gesture', { tag: '@phone' }, async ({ page }) => {
  await handle(page).press('ArrowUp')
  await arrived(page)
  const half = await top(handle(page))
  const work = row(page, /^Cypresses/)
  const finger = await touch(page, work)
  await finger.move(0, -20)
  const held = await top(work) - finger.at.y

  /** What the finger holds stays under it, on the way up and on the way down. WebKit scrolls by whole pixels. */
  const expectHeld = async () => expect(Math.abs(await top(work) - finger.at.y - held)).toBeLessThan(1)

  await finger.move(0, -100)
  await expectHeld()
  await finger.move(0, -280)
  await expectHeld()
  const highest = await top(handle(page))
  await finger.move(0, -60)
  await expectHeld()
  expect(await top(handle(page))).toBe(highest)
  await expect(page.getByRole('main')).toHaveAttribute('inert')

  await finger.move(0, 200)
  await expectHeld()
  expect(await top(handle(page))).toBeGreaterThan(highest)
  await expect(page.getByRole('main')).not.toHaveAttribute('inert')
  await finger.move(0, 160)
  await expectHeld()
  await finger.up()
  await expectStop(page, 'Half height')
  await arrived(page)
  expect(await top(handle(page))).toBeCloseTo(half, 0)
})

test('scrolls on after a flick, and the touch that stops it chooses nothing', { tag: '@phone' }, async ({ page }) => {
  await flickList(page)
  const work = row(page, /^The Dance Class/)
  const stopped = await top(work)
  await (await touch(page, work)).up()
  await page.clock.runFor(100)
  await expect(heading(page)).toHaveText('On view')
  expect(await top(work)).toBeCloseTo(stopped, 0)

  await (await touch(page, work)).up()
  await page.clock.runFor(16)
  await expect(heading(page)).toHaveText('The Dance Class')
  await expectStop(page, 'Half height')
})

test('fits the screen again when the phone is turned, also while the list scrolls on', { tag: '@phone' }, async ({ page }) => {
  await flickList(page)
  const { width, height } = page.viewportSize()!
  await page.setViewportSize({ width: height, height: width })
  await expect.poll(async () => {
    await page.clock.runFor(1000)
    return top(handle(page))
  }).toBeCloseTo(width * 0.1, 0)
})

test('closes when it is pulled down from the lowest stop, and comes back with a button', { tag: '@phone' }, async ({ page }) => {
  const finger = await touch(page, heading(page))
  await finger.move(0, 60)
  await finger.up()
  await expect(sheet(page)).toHaveCount(0)
  await expect(opener(page)).toBeFocused()

  await opener(page).tap()
  await expectStop(page, 'Half height')
  await expect(heading(page)).toBeFocused()
})

test('is set with the handle, by its keys and by a click, and comes up for the Tab key', async ({ page }) => {
  await handle(page).press('Home')
  await expectStop(page, 'Title only')
  await arrived(page)
  const lowest = await top(handle(page))
  await page.keyboard.press('ArrowUp')
  await expectStop(page, 'Half height')
  await page.keyboard.press('End')
  await expectStop(page, 'Full height')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowDown')
  await expectStop(page, 'Half height')
  await arrived(page)
  expect(await top(handle(page))).toBeLessThan(lowest - 200)

  await handle(page).click()
  await expectStop(page, 'Full height')
  await handle(page).click()
  await expectStop(page, 'Title only')
  await arrived(page)
  expect(await top(handle(page))).toBeCloseTo(lowest, 0)

  await back(page, 'Close').focus()
  await page.keyboard.press('Tab')
  await expectStop(page, 'Half height')
})

test('shows the works of a room, and the way to one of them', async ({ page }) => {
  await handle(page).press('Home')
  const room = plan(page).getByRole('button', { name: 'North Hall 1, 3 works' })
  await room.click(nameOf)
  await expect(room).toHaveAttribute('aria-pressed', 'true')
  await expectStop(page, 'Half height')
  await expect(heading(page)).toHaveText('North Hall 1')
  await expect(sheet(page).getByRole('listitem')).toHaveCount(3)

  await row(page, /^Irises/).press('Enter')
  await expect(heading(page)).toHaveText('Irises')
  await expect(heading(page)).toBeFocused()
  await expect(plan(page).getByRole('button', { name: /^Irises, / })).toHaveAttribute('aria-current', 'true')
  await expect(sheet(page)).toContainText('Entrance, Atrium, North Hall 1')

  await page.keyboard.press('Escape')
  await expect(row(page, /^Irises/)).toBeFocused()
  await expect(heading(page)).toHaveText('North Hall 1')
  await page.keyboard.press('Escape')
  await expect(heading(page)).toHaveText('On view')
  await expect(room).toHaveAttribute('aria-pressed', 'false')
  await page.keyboard.press('Escape')
  await expect(sheet(page)).toHaveCount(0)
  await expect(opener(page)).toBeFocused()

  await room.click(nameOf)
  const spot = plan(page).getByRole('button', { name: /^The Harvesters, / })
  await spot.press('Enter')
  await expect(heading(page)).toHaveText('The Harvesters')
  await expectStop(page, 'Half height')
  await page.keyboard.press('Escape')
  await expect(heading(page)).toHaveText('North Hall 5')
  await expect(spot).toBeFocused()
})

test('turns around in the middle of a motion, without a jump', async ({ page }) => {
  await handle(page).press('Home')
  await arrived(page)
  await stopClock(page)
  const tops = [await top(handle(page))]
  async function run(frames: number) {
    for (let i = 0; i < frames; i++) {
      await page.clock.runFor(16)
      tops.push(await top(handle(page)))
    }
    return tops.at(-1)!
  }

  await handle(page).press('End')
  const opening = await run(7)
  await page.keyboard.press('Escape')
  const closing = await run(9)
  await page.keyboard.press('Enter')
  const half = await run(40)

  await expectStop(page, 'Half height')
  expect(opening).toBeLessThan(tops[0]!)
  expect(closing).toBeGreaterThan(opening)
  expect(closing).toBeGreaterThan(half)
  expect(Math.max(...tops.slice(1).map((y, i) => Math.abs(y - tops[i]!)))).toBeLessThan(100)
})

test('covers the plan at its highest stop, and a tap beside it brings the plan back', { tag: '@phone' }, async ({ page }) => {
  await handle(page).press('End')
  await expect(page.locator('main')).toHaveAttribute('inert')
  await expect(sheet(page)).toHaveAttribute('aria-modal', 'true')
  await arrived(page)
  await expect(page.locator('h1')).not.toBeInViewport()
  await row(page, /^Hippopotamus/).focus()
  await page.keyboard.press('Tab')
  await expect(sheet(page).locator(':focus')).toHaveCount(1)
  await page.touchscreen.tap(200, 20)
  await expectStop(page, 'Half height')
  await expect(page.locator('main')).not.toHaveAttribute('inert')
  await expect(sheet(page)).not.toHaveAttribute('aria-modal')
  await expect(sheet(page).locator('.sheet__panel')).toHaveCSS('outline-style', 'none')
})

test('moves the focus with what it shows, not with a drag, at its highest stop, too', { tag: '@phone' }, async ({ page }) => {
  async function raise() {
    await arrived(page)
    const finger = await touch(page, heading(page))
    await finger.move(0, 60 - finger.at.y, 3)
    await finger.up()
    await expectStop(page, 'Full height')
    await arrived(page)
  }
  await raise()
  await expect(page.locator('main')).toHaveAttribute('inert')
  await expect(page.locator(':focus')).toHaveCount(0)

  await row(page, /^Cypresses/).tap()
  await expect(heading(page)).toHaveText('Cypresses')
  await expect(heading(page)).toBeFocused()

  await raise()
  await back(page, 'Back to the works').tap()
  await expect(row(page, /^Cypresses/)).toBeFocused()
  await back(page, 'Close').tap()
  await expect(opener(page)).toBeFocused()
})

test('leaves the plan in use beside it, and follows a mouse and its wheel', { tag: '@desktop' }, async ({ page }) => {
  const mouse = await press(page, heading(page))
  await mouse.move(0, 100 - mouse.at.y)
  await mouse.up()
  await expectStop(page, 'Full height')
  await arrived(page)
  await expect(page.locator('main')).not.toHaveAttribute('inert')
  const [card, map] = [(await sheet(page).locator('.sheet__panel').boundingBox())!, (await plan(page).boundingBox())!]
  expect(map.x).toBeGreaterThan(card.x + card.width)

  const work = row(page, /^The Dance Class/)
  await work.hover()
  const before = await top(work)
  await page.mouse.wheel(0, 150)
  await expect.poll(() => top(work)).toBeCloseTo(before - 150, 0)
  await expectStop(page, 'Full height')

  await plan(page).getByRole('button', { name: 'West Wing 3, 1 work' }).click(nameOf)
  await expect(heading(page)).toHaveText('West Wing 3')
  await expectStop(page, 'Half height')
})

test('scrolls only its own list, not the page around a frame', async ({ page }) => {
  await page.setContent(`<!doctype html><iframe src="${page.url()}&framed" title="Example" style="width: 100%; height: 720px; margin-block: 100px 2000px; border: 0"></iframe>`)
  const app = page.frameLocator('iframe')
  await expect(sheet(app)).toBeVisible()
  await page.evaluate(() => scrollTo(0, 60))

  /** Only the event: Playwright itself scrolls to what it presses. */
  await row(app, /^Cypresses/).dispatchEvent('click')
  await expect(heading(app)).toBeFocused()
  await back(app, 'Back to the works').dispatchEvent('click')
  await expect(row(app, /^Cypresses/)).toBeFocused()
  await back(app, 'Close').dispatchEvent('click')
  await expect(opener(app)).toBeFocused()
  await opener(app).dispatchEvent('click')
  await expect(heading(app)).toBeFocused()
  expect(await page.evaluate(() => scrollY)).toBe(60)
})

test('is accessible at every stop, closed, and with a room and a work', async ({ page }) => {
  test.slow()
  for (const key of ['Home', 'ArrowUp', 'End']) {
    await handle(page).press(key)
    await arrived(page)
    await expectAccessible(page)
  }
  await handle(page).press('ArrowDown')
  await arrived(page)
  await plan(page).getByRole('button', { name: 'East Wing 2, 3 works' }).click(nameOf)
  await expectAccessible(page)
  await row(page, /^Under the Wave/).click()
  await expectAccessible(page)
  for (let i = 0; i < 3; i++)
    await page.keyboard.press('Escape')
  await expect(sheet(page)).toHaveCount(0)
  await expectAccessible(page)
})
