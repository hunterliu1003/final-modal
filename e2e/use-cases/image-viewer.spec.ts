import type { Locator, Page } from '@playwright/test'
import { expect, expectAccessible, settled, test, visit } from './support'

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
  const held = await page.evaluate((property) => {
    const transitions = (document.getAnimations() as CSSTransition[]).filter(({ transitionProperty }) => transitionProperty === property)
    for (const transition of transitions) {
      transition.pause()
      transition.currentTime = 40
    }
    return transitions.length
  }, property)
  expect(held).toBeGreaterThan(0)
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

/** A real finger where a test can have one, so that `touch-action` counts. Elsewhere the mouse, which the viewer follows as well. */
async function press(page: Page, x: number, y: number) {
  const { isMobile, defaultBrowserType } = test.info().project.use
  const finger = isMobile && defaultBrowserType === 'chromium' && await page.context().newCDPSession(page)
  let at = { x, y }

  function go(dx: number, dy: number) {
    const from = at
    at = { x: x + dx, y: y + dy }
    return [0.2, 0.4, 0.6, 0.8, 1].map((part) => {
      const point = { x: from.x + (at.x - from.x) * part, y: from.y + (at.y - from.y) * part }
      return finger
        ? finger.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point] })
        : page.mouse.move(point.x, point.y)
    })
  }

  function letGo() {
    return finger ? finger.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }) : page.mouse.up()
  }

  if (finger) {
    await finger.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] })
  }
  else {
    await page.mouse.move(x, y)
    await page.mouse.down()
  }

  return {
    async move(dx: number, dy: number) {
      await Promise.all(go(dx, dy))
      /** The page hears of a touch with its next frame. */
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    },
    /** Stands still first, and has no speed left. */
    async release() {
      await page.waitForTimeout(100)
      await letGo()
    },
    /** Lets go while it still moves. */
    flick: (dx: number, dy: number) => Promise.all([...go(dx, dy), letGo()]),
  }
}

test('goes through the works with the keyboard, and gives the focus to the one shown last', { tag: '@desktop' }, async ({ page }) => {
  const status = page.getByRole('status')
  await thumbnail(page, 'The Chariot of Apollo').press('Enter')
  await expect(viewer(page, 'The Chariot of Apollo')).toBeVisible()
  await expect(picture(page)).toHaveAccessibleName(/^Four pale horses/)
  await page.keyboard.press('ArrowRight')
  await expect(viewer(page, 'Sudden Shower over Shin-Ōhashi Bridge and Atake')).toBeVisible()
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
  const slow = await press(page, 200, 300)
  await slow.move(-120, 10)
  expect(await box(picture(page))).toEqual([x! - 120, y, width])
  await slow.release()
  await settled(page)
  expect(await box(picture(page))).toEqual([x, y, width])

  const fast = await press(page, 200, 300)
  await fast.flick(-120, 10)
  await expect(viewer(page, 'Irises at Yatsuhashi')).toBeVisible()
  await settled(page)

  const [last] = await box(picture(page))
  const beyond = await press(page, 300, 300)
  await beyond.move(-200, 0)
  expect((await box(picture(page)))[0]).toBeGreaterThan(last! - 100)
  await beyond.release()
  await settled(page)
  await expect(viewer(page, 'Irises at Yatsuhashi')).toBeVisible()

  const flyTo = await holdFlights(page)
  const down = await press(page, 200, 300)
  await down.move(10, 200)
  const letGo = await box(picture(page))
  await down.release()
  await expect(place).toBeFocused()
  expect(await box(picture(page))).toEqual(letGo)
  await flyTo(350)
  await expect(place).toBeInViewport({ ratio: 1 })
  expect(await box(picture(page))).toEqual(await box(place))
})

test('decides once whether a drag goes sideways or down', { tag: '@phone' }, async ({ page }) => {
  await open(page, 'Irises')
  const rest = await box(picture(page))
  const [x, ...others] = rest

  const sideways = await press(page, 200, 200)
  await sideways.move(-60, 10)
  await sideways.move(-60, 300)
  expect(await box(picture(page))).toEqual([x! - 60, ...others])
  await sideways.release()
  await settled(page)
  expect(await box(picture(page))).toEqual(rest)

  const down = await press(page, 200, 200)
  await down.move(10, 60)
  await down.flick(-180, 70)
  await settled(page)
  await expect(viewer(page, 'Irises')).toBeVisible()
  expect(await box(picture(page))).toEqual(rest)
})

test('is caught where it is, on its way to the next work and back from a swipe', async ({ page }) => {
  await open(page, 'Irises')
  await page.keyboard.press('ArrowRight')
  await holdTransitions(page, 'translate')
  const [x, ...others] = await box(picture(page))
  const sideways = await press(page, 200, 300)
  await sideways.move(-20, 0)
  expect(await box(picture(page))).toEqual([x! - 20, ...others])
  await sideways.flick(-40, 0)
  await expect(viewer(page, 'Young Woman with a Water Pitcher')).toBeVisible()
  await settled(page)
  await expect(picture(page)).toBeInViewport({ ratio: 1 })

  const down = await press(page, 200, 300)
  await down.move(0, 100)
  await down.move(0, 90)
  await down.release()
  await holdTransitions(page, 'transform')
  const held = await spot(page, 200, 300)
  const again = await press(page, 200, 300)
  await again.move(0, 60)
  expect(await spot(page, 200, 360)).toEqual(held.map(part => expect.closeTo(part, 1)))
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

test('a mouse may slip on a button, selects text in the label, and closes beside the picture', { tag: '@desktop' }, async ({ page }) => {
  await open(page, 'Cypresses')
  const next = (await page.getByRole('button', { name: 'Next' }).boundingBox())!
  const slip = await press(page, next.x + 20, next.y + 10)
  await slip.move(0, 8)
  await slip.flick(0, 12)
  await settled(page)
  await expect(viewer(page, 'The Dance Class')).toBeVisible()

  const title = (await page.getByRole('heading', { name: 'The Dance Class' }).boundingBox())!
  const text = await press(page, title.x + 1, title.y + title.height / 2)
  await text.move(title.width - 2, 0)
  await text.release()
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
  await expectAccessible(page)
  await open(page, 'Sudden Shower over Shin-Ōhashi Bridge and Atake')
  await expectAccessible(page, '[role=dialog]')
})
