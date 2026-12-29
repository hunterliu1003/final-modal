import type { Locator, Page } from '@playwright/test'
import { expect, expectAccessible, test, visit } from './support'

const plan = (page: Page) => page.getByRole('group', { name: 'Floor plan' })
const sheet = (page: Page) => page.getByRole('dialog', { name: 'Works' })
const handle = (page: Page) => sheet(page).getByRole('slider', { name: 'Height' })
const heading = (page: Page) => sheet(page).getByRole('heading', { level: 2 })
const row = (page: Page, title: RegExp) => sheet(page).getByRole('button', { name: title })
/** Of a room, which has its works on top of it: where its name is. */
const nameOf = { position: { x: 20, y: 14 } }

const top = async (element: Locator) => (await element.boundingBox())!.y
const expectStop = (page: Page, name: string) => expect(handle(page)).toHaveAttribute('aria-valuetext', name)

/** Waits until the sheet has kept still for some frames. Time alone does not tell: a busy machine leaves frames out. */
async function rest(page: Page) {
  await handle(page).evaluate(handle => new Promise<void>((resolve) => {
    let last = 0
    let still = 0
    requestAnimationFrame(function next() {
      const { top } = handle.getBoundingClientRect()
      still = top === last ? still + 1 : 0
      last = top
      if (still < 8)
        requestAnimationFrame(next)
      else
        resolve()
    })
  }))
}

/**
 * Puts a finger on the middle of an element. Chromium takes it as input, with all that a browser does with it.
 * WebKit has no such input for tests: there the page gets the events, and loses the finger to scrolling once it does not prevent that.
 */
async function touch(page: Page, element: Locator) {
  const box = (await element.boundingBox())!
  const x = box.x + box.width / 2
  let y = box.y + box.height / 2
  let time = 1000

  async function webkit() {
    const target = await page.evaluateHandle(([x, y]) => document.elementFromPoint(x!, y!)!, [x, y])
    const start = y
    let lost = false
    return async (type: 'Start' | 'Move' | 'End') => {
      lost = await target.evaluate((target, { type, x, y, time, lost, still }) => {
        const init = { bubbles: true, cancelable: true }
        const send = (event: Event) => target.dispatchEvent(Object.defineProperty(event, 'timeStamp', { value: time }))
        const point = (name: string) => send(new PointerEvent(name, { ...init, clientX: x, clientY: y, pointerId: 1, pointerType: 'touch', isPrimary: true, button: type === 'Move' ? -1 : 0, buttons: type === 'End' ? 0 : 1 }))
        const touches = type === 'End' ? [] : [{ identifier: 1, target, clientX: x, clientY: y }]
        if (!lost)
          point({ Start: 'pointerdown', Move: 'pointermove', End: 'pointerup' }[type])
        const free = send(Object.defineProperty(new Event(`touch${type.toLowerCase()}`, init), 'touches', { value: touches }))
        if (type === 'End' && still)
          send(new MouseEvent('click', { ...init, detail: 1 }))
        if (type !== 'Move' || !free || lost)
          return lost
        point('pointercancel')
        return true
      }, { type, x, y, time, lost, still: y === start })
    }
  }

  async function chromium() {
    const client = await page.context().newCDPSession(page)
    const now = Date.now()
    return (type: 'Start' | 'Move' | 'End') => client.send('Input.dispatchTouchEvent', { type: `touch${type}`, touchPoints: type === 'End' ? [] : [{ x, y }], timestamp: (now + time) / 1000 })
  }

  const send = await (page.context().browser()!.browserType().name() === 'chromium' ? chromium : webkit)()
  await send('Start')
  return {
    get y() { return y },
    /** Up when it is negative, at an even speed, in pixels per millisecond. */
    async move(distance: number, speed = 1) {
      const steps = Math.ceil(Math.abs(distance) / speed / 16)
      for (let i = 0; i < steps; i++) {
        y += distance / steps
        time += 16
        await send('Move')
      }
    },
    /** Lets go, by default after it has stopped. */
    async up({ moving = false } = {}) {
      time += moving ? 1 : 200
      await send('End')
    },
  }
}

test.beforeEach(({ page }) => visit(page, 'snap-sheet'))

test('follows a finger, and comes to rest where its place and its speed lead', { tag: '@phone' }, async ({ page }) => {
  await expectStop(page, 'Title only')
  const finger = await touch(page, heading(page))
  await finger.move(-20)
  const from = await top(handle(page))
  await finger.move(-190)
  expect(await top(handle(page))).toBeCloseTo(from - 190, 0)
  await finger.move(30)
  expect(await top(handle(page))).toBeCloseTo(from - 160, 0)
  await finger.up()
  await expectStop(page, 'Half height')
  await rest(page)

  const flick = await touch(page, heading(page))
  await flick.move(40, 0.5)
  await flick.up({ moving: true })
  await expectStop(page, 'Title only')
  await rest(page)

  const skip = await touch(page, heading(page))
  await skip.move(-200, 3)
  await skip.up({ moving: true })
  await expectStop(page, 'Full height')
  await rest(page)

  const highest = await top(handle(page))
  const last = row(page, /^Hippopotamus/)
  await last.focus()
  const beyond = await touch(page, last)
  await beyond.move(20)
  const held = await top(last) - beyond.y
  await beyond.move(-140)
  expect(await top(handle(page))).toBeLessThan(highest - 15)
  expect(await top(handle(page))).toBeGreaterThan(highest - 60)
  /** On the way back, the list comes before the sheet. */
  await beyond.move(220)
  expect(await top(handle(page))).toBeCloseTo(highest, 0)
  expect(await top(last) - beyond.y).toBeCloseTo(held, 0)
  await beyond.move(-220)
  await beyond.up()
  await rest(page)
  expect(await top(handle(page))).toBeCloseTo(highest, 0)
})

test('goes from moving the sheet to scrolling the list and back in one gesture', { tag: '@phone' }, async ({ page }) => {
  await handle(page).press('ArrowUp')
  await rest(page)
  const half = await top(handle(page))
  const work = row(page, /^Cypresses/)
  const finger = await touch(page, work)
  await finger.move(-20)
  const held = await top(work) - finger.y

  /** What the finger holds stays under it, on the way up and on the way down. WebKit scrolls by whole pixels. */
  const expectHeld = async () => expect(Math.abs(await top(work) - finger.y - held)).toBeLessThan(1)

  await finger.move(-100)
  await expectHeld()
  await finger.move(-280)
  await expectHeld()
  const highest = await top(handle(page))
  await finger.move(-60)
  await expectHeld()
  expect(await top(handle(page))).toBe(highest)
  await expect(page.getByRole('main')).toHaveAttribute('inert')

  await finger.move(200)
  await expectHeld()
  expect(await top(handle(page))).toBeGreaterThan(highest)
  await expect(page.getByRole('main')).not.toHaveAttribute('inert')
  await finger.move(160)
  await expectHeld()
  await finger.up()
  await expectStop(page, 'Half height')
  await rest(page)
  expect(await top(handle(page))).toBeCloseTo(half, 0)
})

test('scrolls on after a flick, and the touch that stops it chooses nothing', { tag: '@phone' }, async ({ page }) => {
  await handle(page).press('End')
  await rest(page)
  const work = row(page, /^The Chariot of Apollo/)
  const flick = await touch(page, work)
  await flick.move(-150, 2)
  const released = await top(work)
  await flick.up({ moving: true })
  await expect.poll(() => top(work)).toBeLessThan(released - 100)

  await (await touch(page, row(page, /^The Harvesters/))).up()
  const stopped = await top(work)
  await page.waitForTimeout(100)
  expect(await top(work)).toBe(stopped)
  await expect(heading(page)).toHaveText('On view')

  await (await touch(page, row(page, /^The Harvesters/))).up()
  await expect(heading(page)).toHaveText('The Harvesters')
  await expectStop(page, 'Half height')
})

test('closes when it is pulled down from the lowest stop, and comes back with a button', { tag: '@phone' }, async ({ page }) => {
  const finger = await touch(page, heading(page))
  await finger.move(60)
  await finger.up()
  await expect(sheet(page)).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Show the works' })).toBeFocused()

  await page.getByRole('button', { name: 'Show the works' }).tap()
  await expectStop(page, 'Half height')
  await expect(heading(page)).toBeFocused()
})

test('is set with the handle: by its keys, and by a click for the next stop', async ({ page }) => {
  await handle(page).press('Home')
  await expectStop(page, 'Title only')
  await rest(page)
  const lowest = await top(handle(page))
  await page.keyboard.press('ArrowUp')
  await expectStop(page, 'Half height')
  await page.keyboard.press('End')
  await expectStop(page, 'Full height')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowDown')
  await expectStop(page, 'Half height')
  await rest(page)
  expect(await top(handle(page))).toBeLessThan(lowest - 200)

  await handle(page).click()
  await expectStop(page, 'Full height')
  await handle(page).click()
  await expectStop(page, 'Title only')
  await rest(page)
  expect(await top(handle(page))).toBeCloseTo(lowest, 0)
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
  await expect(page.getByRole('button', { name: 'Show the works' })).toBeFocused()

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
  await rest(page)
  /** From here on, the time of the page moves by hand, or a busy machine would skip what happens in between. */
  await page.clock.install()
  await page.clock.pauseAt(Date.now() + 60_000)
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
  await rest(page)
  await page.touchscreen.tap(200, 20)
  await expectStop(page, 'Half height')
  await expect(page.locator('main')).not.toHaveAttribute('inert')
  await expect(sheet(page)).toHaveAttribute('aria-modal', 'false')
})

test('leaves the plan in use beside it, and follows a mouse and its wheel', { tag: '@desktop' }, async ({ page }) => {
  await heading(page).hover()
  await page.mouse.down()
  await page.mouse.move(200, 100, { steps: 8 })
  await page.mouse.up()
  await expectStop(page, 'Full height')
  await rest(page)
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

test('is accessible at every stop, closed, and with a room and a work', async ({ page }) => {
  for (const key of ['Home', 'ArrowUp', 'End']) {
    await handle(page).press(key)
    await rest(page)
    await expectAccessible(page)
  }
  await handle(page).press('ArrowDown')
  await rest(page)
  await plan(page).getByRole('button', { name: 'East Wing 2, 3 works' }).click(nameOf)
  await expectAccessible(page)
  await row(page, /^Under the Wave/).click()
  await expectAccessible(page)
  for (let i = 0; i < 3; i++)
    await page.keyboard.press('Escape')
  await expect(sheet(page)).toHaveCount(0)
  await expectAccessible(page)
})
