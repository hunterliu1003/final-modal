import type { Locator, Page } from '@playwright/test'
import { expect, expectAccessible, press, settled, test, touch, visit } from './support'

const tool = (page: Page, name: string) => page.getByRole('group', { name: 'Windows' }).getByRole('button', { name })
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const field = (page: Page, name: string) => page.getByRole('spinbutton', { name })
/** The dialog itself is the part of the screen that a window stays in. */
const pane = (page: Page, name: string) => page.getByRole('dialog', { name }).locator('.window__content')

type Box = Record<'x' | 'y' | 'width' | 'height', number>

const box = async (target: Locator): Promise<Box> => (await target.boundingBox())!

/** To half a pixel. */
const near = (part: Partial<Box>) => Object.fromEntries(Object.entries(part).map(([side, value]) => [side, expect.closeTo(value, 0)]))

async function restingBox(page: Page, name: string) {
  await expect(pane(page, name)).toHaveCSS('opacity', '1')
  await settled(page)
  return box(pane(page, name))
}

/** Holds an element that it has moved by so much. */
async function drag(page: Page, target: Locator, x: number, y: number) {
  const mouse = await press(page, target)
  await mouse.move(x, y)
  return mouse
}

/** The window that is seen at a point. */
const windowAt = (page: Page, x: number, y: number) => page.evaluate(([x, y]) => document.elementFromPoint(x!, y!)!.closest('[role=dialog]')?.getAttribute('aria-label'), [x, y])

test.beforeEach(({ page }) => visit(page, 'floating-windows'))

test('opens, moves, resizes and closes with the keyboard, and comes back where it was', { tag: '@desktop' }, async ({ page }) => {
  await tool(page, 'Light').press('Enter')
  await expect(button(page, 'Move Light')).toBeFocused()
  const { x, y, width, height } = await restingBox(page, 'Light')
  await button(page, 'Resize Light').press('ArrowLeft')
  await page.keyboard.press('Shift+ArrowUp')
  expect(await restingBox(page, 'Light')).toEqual(near({ x, y, width: width - 10, height: height - 50 }))
  await button(page, 'Move Light').press('ArrowUp')
  await page.keyboard.press('Shift+ArrowUp')
  await page.keyboard.press('Shift+ArrowLeft')
  const changed = near({ x: x - 50, y: y - 60, width: width - 10, height: height - 50 })
  expect(await restingBox(page, 'Light')).toEqual(changed)

  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(tool(page, 'Light')).toBeFocused()
  await expect(tool(page, 'Light')).toHaveAttribute('aria-pressed', 'false')
  await page.keyboard.press('Enter')
  await expect(tool(page, 'Light')).toHaveAttribute('aria-pressed', 'true')
  expect(await restingBox(page, 'Light')).toEqual(changed)
})

test('brings a window to the front that is pressed or gets the focus, and Esc closes only that', { tag: '@desktop' }, async ({ page }) => {
  await tool(page, 'Position').click()
  await tool(page, 'Light').click()
  await settled(page)
  await (await drag(page, button(page, 'Move Light'), -760, -60)).up()
  const light = await restingBox(page, 'Light')
  const inFront = () => windowAt(page, light.x + 20, light.y + light.height - 20)

  expect(await inFront()).toBe('Light')
  await page.getByText('93.4 × 74 cm').click()
  await expect.poll(inFront).toBe('Position')
  await page.getByRole('slider', { name: 'Warmth' }).focus()
  await expect.poll(inFront).toBe('Light')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Light' })).toHaveCount(0)

  await expect(tool(page, 'Light')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(tool(page, 'Position')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('dialog', { name: 'Position' })).toBeVisible()
})

test('leaves the wall in use', { tag: '@desktop' }, async ({ page }) => {
  await tool(page, 'Position').click()
  await expect(field(page, 'From the left')).toHaveValue('249')

  const work = button(page, 'Cypresses')
  await work.press('ArrowRight')
  await work.press('Shift+ArrowUp')
  await expect(field(page, 'From the left')).toHaveValue('250')
  await expect(field(page, 'Center height')).toHaveValue('155')
  await expect(page.getByText('34 cm', { exact: true })).toBeVisible()
  await expect(page.getByText('32 cm', { exact: true })).toBeVisible()
  await expect(page.getByRole('status')).toHaveText('Cypresses: 34 cm free on the left, 32 cm on the right, center at 155 cm')
  await expect(page.getByText('34 cm', { exact: true })).toHaveCount(0)

  /** The wall has 560 cm in 1280 pixels. */
  const irises = await drag(page, button(page, 'Irises'), -32, 0)
  await expect(page.getByText('19 cm', { exact: true })).toBeVisible()
  await irises.up()
  await expect(field(page, 'From the left')).toHaveValue('417')

  await field(page, 'From the left').fill('700')
  await field(page, 'From the left').press('Enter')
  await expect(field(page, 'From the left')).toHaveValue('464')
  await expect.poll(() => box(button(page, 'Irises'))).toMatchObject(near({ x: (560 - 96.1) * 1280 / 560 }))

  /** Given up with the window: only Enter or the way out of the field hangs the work somewhere else. */
  await field(page, 'From the left').fill('100')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await tool(page, 'Position').click()
  await expect(field(page, 'From the left')).toHaveValue('464')
})

test('changes the light on the wall, and keeps the notes', async ({ page }) => {
  await tool(page, 'Light').click()
  await page.getByRole('radio', { name: 'Madder' }).check()
  await expect(page.locator('.plan__wall')).toHaveCSS('background-color', 'rgb(138, 59, 50)')
  await page.getByRole('slider', { name: 'Brightness' }).press('End')
  await expect(page.getByText('250 lux')).toBeVisible()
  await button(page, 'Close Light').click()

  await tool(page, 'Notes').click()
  await page.getByRole('textbox', { name: 'Notes' }).fill('Madder at 250 lux is too much')
  await button(page, 'Close Notes').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await tool(page, 'Notes').click()
  await expect(page.getByRole('textbox', { name: 'Notes' })).toHaveValue('Madder at 250 lux is too much')
})

test('stays on the screen when it is dragged off it, resized, and when the screen gets smaller', { tag: '@desktop' }, async ({ page }) => {
  await tool(page, 'Light').click()
  await settled(page)
  await (await drag(page, button(page, 'Move Light'), -400, -300)).up()
  const { x, y } = await restingBox(page, 'Light')

  await (await drag(page, button(page, 'Resize Light'), 900, 900)).up()
  expect(await restingBox(page, 'Light')).toEqual(near({ x, y, width: 1272 - x, height: 640 - y }))

  await (await drag(page, button(page, 'Resize Light'), -1200, -600)).up()
  expect(await restingBox(page, 'Light')).toEqual(near({ x, y, width: 192, height: 208 }))

  await page.setViewportSize({ width: 700, height: 340 })
  expect(await restingBox(page, 'Light')).toEqual(near({ x: 692 - 192, y: 260 - 208, width: 192, height: 208 }))
  await page.setViewportSize({ width: 1280, height: 720 })
  expect(await restingBox(page, 'Light')).toEqual(near({ x, y, width: 192, height: 208 }))

  await (await drag(page, button(page, 'Move Light'), -700, -500)).up()
  expect(await restingBox(page, 'Light')).toEqual(near({ x: 8, y: 8, width: 192, height: 208 }))
})

test('glides on when it is thrown, and can be caught on its way', { tag: '@desktop' }, async ({ page }) => {
  const bar = button(page, 'Move Light')
  const fling = async (x: number) => (await drag(page, bar, x, 0)).up({ moving: true })
  await tool(page, 'Light').click()
  /** Away from the edge of the screen, which would stop it. */
  await (await drag(page, bar, -200, 0)).up()
  /** On a slow machine the pointer may have stopped before it lets go. */
  await expect(async () => {
    const { x } = await restingBox(page, 'Light')
    await fling(-60)
    expect((await restingBox(page, 'Light')).x).toBeLessThan(x - 70)
  }).toPass()

  /** Slowly enough for a test to catch it. */
  await page.evaluate(() => {
    const { animate } = Element.prototype
    Element.prototype.animate = function (...options) {
      const animation = animate.apply(this, options)
      animation.playbackRate = 0.05
      return animation
    }
  })
  await fling(60)
  const hand = await press(page, bar)
  const caught = await box(pane(page, 'Light'))
  await page.waitForTimeout(300)
  expect(await box(pane(page, 'Light'))).toEqual(near(caught))
  await hand.move(-30, -20)
  expect(await box(pane(page, 'Light'))).toEqual(near({ ...caught, x: caught.x - 30, y: caught.y - 20 }))
  await hand.up()

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await fling(60)
  expect(await restingBox(page, 'Light')).toEqual(near({ ...caught, x: caught.x + 30, y: caught.y - 20 }))
})

test('can be closed while it opens, and opened while it closes', { tag: '@desktop' }, async ({ page }) => {
  await tool(page, 'Notes').press('Enter')
  await expect(button(page, 'Move Notes')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(tool(page, 'Notes')).toHaveAttribute('aria-pressed', 'false')
  await page.keyboard.press('Enter')
  await expect(button(page, 'Move Notes')).toBeFocused()
  await restingBox(page, 'Notes')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(tool(page, 'Notes')).toBeFocused()
})

test('is as wide as a phone, and moves up and down there', { tag: '@phone' }, async ({ page }) => {
  const screen = page.viewportSize()!
  await tool(page, 'Position').tap()
  const start = await restingBox(page, 'Position')
  expect(start).toMatchObject(near({ x: 8, width: screen.width - 16 }))
  await (await drag(page, button(page, 'Move Position'), 60, -150)).up()
  expect(await restingBox(page, 'Position')).toEqual(near({ ...start, y: start.y - 150 }))

  await field(page, 'From the left').fill('0')
  await field(page, 'From the left').press('Enter')
  await expect(button(page, 'Cypresses')).toBeInViewport({ ratio: 0.99 })
})

test('scrolls the wall with a finger, and drags the work that was tapped', { tag: '@phone' }, async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium')
  await tool(page, 'Position').tap()
  const print = button(page, 'Ejiri in Suruga Province')
  await page.locator('.plan__stage').evaluate(stage => stage.scrollTo({ left: 200, behavior: 'instant' }))
  const { x } = await box(print)
  const scrolling = await touch(page, print)
  await scrolling.move(60, 0)
  await scrolling.up()
  await expect.poll(async () => (await box(print)).x).toBeGreaterThan(x + 30)

  await print.tap()
  await expect(field(page, 'From the left')).toHaveValue('164')
  /** The wall has 560 cm in about 1200 pixels. */
  const dragging = await touch(page, print)
  await dragging.move(-60, 0)
  await dragging.up()
  expect(Number(await field(page, 'From the left').inputValue())).toBeCloseTo(164 - 28, -1)
})

test('raises the window that a finger drags', { tag: '@phone' }, async ({ page }) => {
  await tool(page, 'Position').tap()
  await tool(page, 'Light').tap()
  /** It sticks out above the other one. */
  const { x, y, height } = await restingBox(page, 'Position')
  expect(await windowAt(page, x + 60, y + height / 2)).toBe('Light')
  const finger = await touch(page, { x: x + 60, y: y + 8 })
  await finger.move(0, -40)
  await finger.up()
  await settled(page)
  expect(await windowAt(page, x + 60, y + height / 2)).toBe('Position')
  expect((await restingBox(page, 'Position')).y).toBeLessThan(y - 30)
})

test('leaves the wheel to the page around a frame', { tag: '@desktop' }, async ({ page }) => {
  await page.setContent(`<!doctype html><iframe src="${page.url()}&framed" title="Example" style="width: 100%; height: 600px; margin-bottom: 1000px"></iframe>`)
  await page.frameLocator('iframe').getByRole('button', { name: 'Cypresses', exact: true }).hover()
  await page.mouse.wheel(0, 300)
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100)
})

test('is accessible, with nothing open, everything open, and while a work moves', async ({ page }) => {
  test.slow()
  await expectAccessible(page)
  for (const name of ['Position', 'Light', 'Notes'])
    await tool(page, name).click()
  await drag(page, button(page, 'Cypresses'), 20, 0)
  await expect(page.getByText(/^\d+ cm$/)).toHaveCount(2)
  await expectAccessible(page)
})
