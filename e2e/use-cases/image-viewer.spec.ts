import type { Locator, Page } from '@playwright/test'
import { expect, expectAccessible, press, settled, test, touch, visit } from './support'

const thumbnail = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const viewer = (page: Page, name?: string) => page.getByRole('dialog', { name, exact: true })
const picture = (page: Page) => page.locator('figure:not([inert])').getByRole('img')

test.beforeEach(({ page }) => visit(page, 'image-viewer'))

async function open(page: Page, name: string) {
  await thumbnail(page, name).click()
  await expect(viewer(page, name)).toBeVisible()
  await settled(page)
}

async function box(target: Locator) {
  const { x, y, width } = (await target.boundingBox())!
  return [x, y, width].map(Math.round)
}

/** What part of the picture is at a point of the screen: a finger that holds it stays on that one. */
async function spot(page: Page, x: number, y: number) {
  const { x: left, y: top, width, height } = (await picture(page).boundingBox())!
  return [(x - left) / width, (y - top) / height]
}

/** Stops what is on its way, shortly after its start. */
async function holdTransitions(page: Page, property: string) {
  await expect.poll(() => page.evaluate((property) => {
    const transitions = (document.getAnimations() as CSSTransition[]).filter(({ transitionProperty }) => transitionProperty === property)
    for (const transition of transitions) {
      transition.pause()
      transition.currentTime = 40
    }
    return transitions.length
  }, property)).toBeGreaterThan(0)
}

/** Flights wait for the test to say how far they are. */
async function holdFlights(page: Page) {
  await page.evaluate(() => {
    const { animate } = Element.prototype
    Element.prototype.animate = function (...options) {
      const flight = animate.apply(this, options)
      flight.pause()
      return Object.assign(window, { flight }).flight
    }
  })
  return (time: number) => page.evaluate((time) => {
    const { flight } = window as unknown as { flight: Animation }
    flight.currentTime = time
  }, time)
}

/** A finger where the screen has one, so that `touch-action` counts, or else the mouse. */
const hold = (page: Page, x: number, y: number) => (test.info().project.use.isMobile ? touch : press)(page, { x, y })

test('goes through the works with the keyboard, and gives the focus to the one shown last', { tag: '@desktop' }, async ({ page }) => {
  const status = page.getByRole('status')
  await thumbnail(page, 'The Chariot of Apollo').press('Enter')
  await expect(viewer(page, 'The Chariot of Apollo')).toBeVisible()
  await expect(picture(page)).toHaveAccessibleName(/^Four pale horses/)
  /** The large picture, over the small one. */
  await expect(page.locator('figure:not([inert]) img').nth(1)).toHaveCSS('opacity', '1')
  const wall = page.locator('.viewer__backdrop')
  const color = await wall.evaluate(element => getComputedStyle(element).backgroundColor)
  await page.keyboard.press('ArrowRight')
  await expect(viewer(page, 'Sudden Shower over Shin-Ōhashi Bridge and Atake')).toBeVisible()
  await expect(wall).not.toHaveCSS('background-color', color)
  await expect(status).toHaveText('Sudden Shower over Shin-Ōhashi Bridge and Atake, 3 of 14')

  /** The label has the focus, and goes away with it. */
  await page.getByText('The rain is cut').click()
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('ArrowLeft')
  await expect(status).toHaveText('Under the Wave off Kanagawa, 1 of 14')
  await expect(page.getByRole('button', { name: 'Previous' })).toBeDisabled()
  await page.keyboard.press('ArrowLeft')
  await expect(status).toHaveText('Under the Wave off Kanagawa, 1 of 14')

  await page.keyboard.press('Escape')
  await expect(viewer(page)).toHaveCount(0)
  await expect(thumbnail(page, 'Under the Wave off Kanagawa')).toBeFocused()
})

test('a picture grows out of its thumbnail and shrinks back into it, also from halfway', async ({ page }) => {
  const flyTo = await holdFlights(page)
  const place = thumbnail(page, 'Irises')
  await place.click()
  await expect(place).toHaveCSS('opacity', '0')
  expect(await box(picture(page))).toEqual(await box(place))

  await flyTo(60)
  const halfway = await box(picture(page))
  expect(halfway).not.toEqual(await box(place))
  await page.keyboard.press('Escape')
  await expect(place).toBeFocused()
  expect(await box(picture(page))).toEqual(halfway)

  await flyTo(60)
  const further = await box(picture(page))
  expect(further).not.toEqual(halfway)
  await page.keyboard.press('Enter')
  await expect(place).not.toBeFocused()
  expect(await box(picture(page))).toEqual(further)
  await page.keyboard.press('Escape')
  await expect(place).toBeFocused()

  await flyTo(350)
  expect(await box(picture(page))).toEqual(await box(place))
  await page.evaluate(() => (window as unknown as { flight: Animation }).flight.finish())
  await expect(viewer(page)).toHaveCount(0)
  await expect(place).toHaveCSS('opacity', '1')
})

test('follows a finger sideways, and goes down with it into the place of the work it came to', { tag: '@phone' }, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 })
  const place = thumbnail(page, 'Irises at Yatsuhashi')
  await expect(place).not.toBeInViewport()
  await open(page, 'Under the Wave off Kanagawa')
  for (let i = 2; i < 14; i++)
    await page.keyboard.press('ArrowRight')
  await expect(viewer(page, 'Young Woman with a Water Pitcher')).toBeVisible()
  await settled(page)

  const [x, y, width] = await box(picture(page))
  const slow = await touch(page, { x: 200, y: 300 })
  await slow.move(-120, 10)
  expect(await box(picture(page))).toEqual([x! - 120, y, width])
  await slow.up()
  await settled(page)
  expect(await box(picture(page))).toEqual([x, y, width])

  const fast = await touch(page, { x: 200, y: 300 })
  await fast.move(-120, 10)
  await fast.up({ moving: true })
  await expect(viewer(page, 'Irises at Yatsuhashi')).toBeVisible()
  await settled(page)

  const [last] = await box(picture(page))
  const beyond = await touch(page, { x: 300, y: 300 })
  await beyond.move(-200, 0)
  expect((await box(picture(page)))[0]).toBeGreaterThan(last! - 100)
  await beyond.up()
  await settled(page)
  await expect(viewer(page, 'Irises at Yatsuhashi')).toBeVisible()

  const flyTo = await holdFlights(page)
  const down = await touch(page, { x: 200, y: 300 })
  await down.move(10, 200)
  await expect(place).toBeInViewport({ ratio: 1 })
  const letGo = await box(picture(page))
  await down.up()
  await expect(place).toBeFocused()
  expect(await box(picture(page))).toEqual(letGo)
  await flyTo(350)
  expect(await box(picture(page))).toEqual(await box(place))
})

test('decides once whether a drag goes sideways or down', async ({ page }) => {
  await open(page, 'Irises')
  const rest = await box(picture(page))
  const [x, ...others] = rest

  const sideways = await hold(page, 200, 200)
  await sideways.move(-60, 10)
  await sideways.move(0, 290)
  expect(await box(picture(page))).toEqual([x! - 60, ...others])
  await sideways.up()
  await settled(page)
  expect(await box(picture(page))).toEqual(rest)

  const held = await spot(page, 200, 200)
  const down = await hold(page, 200, 200)
  await down.move(-7, 3)
  await down.move(17, 57)
  await down.move(-190, 60)
  expect(await spot(page, 200, 320)).toEqual(held.map(part => expect.closeTo(part, 1)))
  await down.up()
  await expect(viewer(page)).toHaveCount(0)
  await expect(thumbnail(page, 'Irises')).toBeFocused()
})

test('is caught where it is, on its way to the next work and back from a swipe', async ({ page }) => {
  await open(page, 'Irises')
  await page.keyboard.press('ArrowRight')
  await holdTransitions(page, 'translate')
  const [x, ...others] = await box(picture(page))
  const sideways = await hold(page, 200, 300)
  await sideways.move(-20, 0)
  expect(await box(picture(page))).toEqual([x! - 20, ...others])
  await sideways.move(-20, 0)
  await sideways.up({ moving: true })
  await expect(viewer(page, 'Young Woman with a Water Pitcher')).toBeVisible()
  await settled(page)
  await expect(picture(page)).toBeInViewport({ ratio: 1 })

  /** A script takes it back, only as far as the test lets time go on. Angular needs a frame of that to show anything new. */
  await page.clock.install()
  await page.clock.pauseAt(Date.now() + 60_000)
  const down = await hold(page, 200, 300)
  await down.move(0, 100)
  await down.move(0, -10)
  await page.clock.runFor(16)
  const [, pulled] = await box(picture(page))
  await down.up()
  await page.clock.runFor(60)
  expect((await box(picture(page)))[1]).toBeLessThan(pulled! - 20)
  const caught = await box(picture(page))
  const held = await spot(page, 60, 200)
  const again = await hold(page, 60, 200)
  expect(await box(picture(page))).toEqual(caught)
  await again.move(0, 60)
  await page.clock.runFor(16)
  expect(await spot(page, 60, 260)).toEqual(held.map(part => expect.closeTo(part, 1)))
})

test('opens another work while one still flies home', async ({ page }) => {
  await open(page, 'Cypresses')
  const rest = await box(picture(page))
  await page.keyboard.press('Escape')
  await open(page, 'The Dance Class')
  await page.keyboard.press('ArrowLeft')
  await expect(viewer(page, 'Cypresses')).toBeVisible()
  await settled(page)
  expect(await box(picture(page))).toEqual(rest)
})

test('finds its place on the page after the phone was turned', { tag: '@phone' }, async ({ page }) => {
  await open(page, 'Cypresses')
  await page.setViewportSize({ width: 844, height: 340 })
  await page.keyboard.press('Escape')
  await expect(thumbnail(page, 'Cypresses')).toBeFocused()
  await expect(thumbnail(page, 'Cypresses')).toBeInViewport({ ratio: 1 })
})

test('lets one finger look around once two have zoomed in', { tag: '@phone' }, async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'No test can pinch there.')
  await open(page, 'The Harvesters')
  const client = await page.context().newCDPSession(page)
  await client.send('Input.synthesizePinchGesture', { x: 200, y: 300, scaleFactor: 2.5 })
  await settled(page)
  const view = () => page.evaluate(() => [visualViewport!.offsetLeft, visualViewport!.offsetTop])
  const [left, top] = await view()
  const finger = await touch(page, { x: 80, y: 80 })
  await finger.move(-40, 40)
  await finger.up()
  const [x, y] = await view()
  expect(x).toBeGreaterThan(left!)
  expect(y).toBeLessThan(top!)
  await expect(viewer(page, 'The Harvesters')).toBeVisible()
})

test('a mouse may slip on a button, selects text in the label, and closes beside the picture', { tag: '@desktop' }, async ({ page }) => {
  await open(page, 'Cypresses')
  const next = (await page.getByRole('button', { name: 'Next' }).boundingBox())!
  const slip = await press(page, { x: next.x + 20, y: next.y + 10 })
  await slip.move(3, 8)
  await slip.up()
  await settled(page)
  await expect(viewer(page, 'The Dance Class')).toBeVisible()

  const title = (await page.getByRole('heading', { name: 'The Dance Class' }).boundingBox())!
  const text = await press(page, { x: title.x + 1, y: title.y + title.height / 2 })
  await text.move(title.width - 2, 0)
  await text.up()
  expect(await page.evaluate(() => String(getSelection()))).toBe('The Dance Class')
  await expect(viewer(page, 'The Dance Class')).toBeVisible()

  await page.mouse.click(title.x, title.y - 100)
  await expect(viewer(page)).toHaveCount(0)
})

test('does not travel when the visitor prefers less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await holdFlights(page)
  await open(page, 'Irises')
  await expect(picture(page)).toBeInViewport({ ratio: 1 })
  await page.keyboard.press('Escape')
  await expect(viewer(page)).toHaveCount(0)
})

test('is accessible, closed and open', async ({ page }) => {
  test.slow()
  await expectAccessible(page)
  await open(page, 'Sudden Shower over Shin-Ōhashi Bridge and Atake')
  await expectAccessible(page, '[role=dialog]')
})
