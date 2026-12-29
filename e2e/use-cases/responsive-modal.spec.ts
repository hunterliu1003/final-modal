import type { Locator, Page } from '@playwright/test'
import { expect, expectAccessible, settled, test, visit } from './support'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const modal = (page: Page, name?: string) => page.getByRole('dialog', { name })
const top = async (page: Page) => Math.round((await page.locator('.responsive-modal__content').boundingBox())!.y)

/** A sheet touches the bottom edge and both sides, a dialog has the same room at opposite sides. */
async function form(page: Page) {
  const box = (await page.locator('.responsive-modal__content').boundingBox())!
  const viewport = page.viewportSize()!
  const above = Math.round(box.y)
  const below = Math.round(viewport.height - box.y - box.height)
  const before = Math.round(box.x)
  const after = Math.round(viewport.width - box.x - box.width)
  if (above > 20 && below === 0 && before === 0 && after === 0)
    return 'sheet'
  if (above > 20 && above === below && before > 20 && before === after)
    return 'dialog'
}

/** Playwright only taps. */
async function touch(target: Locator, type: 'touchstart' | 'touchmove' | 'touchend', y = 0) {
  const touches = [{ identifier: 0, clientX: 150, clientY: 100 + y }]
  await target.dispatchEvent(type, type === 'touchend' ? {} : { touches, targetTouches: touches, changedTouches: touches })
}

async function swipeDown(target: Locator, distance: number) {
  await touch(target, 'touchstart')
  for (const part of [0.1, 0.4, 0.7, 1])
    await touch(target, 'touchmove', distance * part)
}

/** From a button: anywhere else in a dialog, a mouse selects text. */
async function swipeWithMouse(page: Page) {
  const { x, y, width, height } = (await modal(page).getByRole('button', { name: 'Close' }).boundingBox())!
  await page.mouse.move(x + width / 2, y + height / 2)
  await page.mouse.down()
  await page.mouse.move(x + width / 2, y + 200, { steps: 4 })
  await page.mouse.up()
  await settled(page)
}

test.beforeEach(({ page }) => visit(page, 'responsive-modal'))

test('is a dialog in the middle, named by its heading, that a keyboard opens, scrolls and closes', { tag: '@desktop' }, async ({ page }) => {
  await button(page, 'The story').press('Enter')
  await expect(modal(page, 'The hunt for the unicorn')).toBeVisible()
  await expect.poll(() => form(page)).toBe('dialog')

  const end = modal(page).getByRole('heading', { name: 'And a frog' })
  await expect(end).not.toBeInViewport()
  await page.keyboard.press('End')
  await expect(end).toBeInViewport()

  await page.keyboard.press('Escape')
  await expect(modal(page)).toHaveCount(0)
  await expect(button(page, 'The story')).toBeFocused()
})

test('is a sheet at the bottom edge, that a finger takes away', { tag: '@phone' }, async ({ page }) => {
  await button(page, 'The story').tap()
  await expect.poll(() => form(page)).toBe('sheet')
  const rest = await top(page)

  const end = modal(page).getByText('It sits among the violets')
  await end.scrollIntoViewIfNeeded()
  await swipeDown(end, 180)
  expect(await top(page)).toBe(rest)
  await touch(end, 'touchend')
  await expect(modal(page)).toBeVisible()

  const heading = modal(page).getByRole('heading', { name: 'The hunt for the unicorn' })
  await swipeDown(heading, 180)
  expect(await top(page)).toBe(rest + 180)
  await touch(heading, 'touchend')
  await expect(modal(page)).toHaveCount(0)
})

test('changes its form while it is open, and keeps what was entered', { tag: '@desktop' }, async ({ page }) => {
  await button(page, 'Save').click()
  const kids = modal(page).getByRole('checkbox', { name: 'With the kids' })
  const field = modal(page).getByRole('textbox', { name: 'New list' })
  await kids.check()
  await field.fill('Flowers')

  await page.setViewportSize({ width: 390, height: 844 })
  await expect.poll(() => form(page)).toBe('sheet')
  await page.setViewportSize({ width: 1024, height: 768 })
  await expect.poll(() => form(page)).toBe('dialog')

  await expect(kids).toBeChecked()
  await expect(field).toHaveValue('Flowers')
  await expect(field).toBeFocused()

  /** Only the sheet can be swiped away. */
  await swipeWithMouse(page)
  await expect(modal(page)).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  await swipeWithMouse(page)
  await expect(modal(page)).toHaveCount(0)
})

test('ends where the last key says, whatever still moves', async ({ page, isMobile }) => {
  for (let i = 0; i < 3; i++) {
    await button(page, 'Share').press('Enter')
    await expect(modal(page)).toBeVisible()
    await page.keyboard.press('Escape')
  }
  await button(page, 'Share').press('Enter')
  await expect.poll(() => form(page)).toBe(isMobile ? 'sheet' : 'dialog')
  await settled(page)
  await page.keyboard.press('Escape')
  await expect(modal(page)).toHaveCount(0)
})

test('copies the link and the citation, and says so, and hands the link to the system', async ({ page }) => {
  await button(page, 'Share').click()
  await expect(button(page, 'More ways to share')).toHaveCount(0)

  /** What leaves the page goes into its title. */
  await page.addInitScript(() => {
    const show = (text: string) => document.title = text
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text: string) => show(text) } })
    navigator.canShare = () => true
    navigator.share = async ({ title, url } = {}) => void show(`${title}, ${url}`)
  })
  await page.reload()
  await button(page, 'Share').click()

  await button(page, 'Copy link').click()
  await expect(modal(page).getByRole('status').filter({ hasText: 'Copied' })).toHaveCount(1)
  await expect(page).toHaveTitle('https://atrium.example/unicorn')
  await button(page, 'Copy citation').click()
  await expect(page).toHaveTitle(/^The Unicorn Rests in a Garden, 1495–1505\. .*\/unicorn$/)
  await button(page, 'More ways to share').click()
  await expect(page).toHaveTitle('The Unicorn Rests in a Garden, https://atrium.example/unicorn')
})

test('saves to a list and to a new one, and remembers it', async ({ page }) => {
  await button(page, 'Save').click()
  await modal(page).getByRole('checkbox', { name: 'With the kids 2 works' }).check()
  await modal(page).getByRole('textbox', { name: 'New list' }).fill('Flowers')
  await page.keyboard.press('Enter')
  await expect(modal(page).getByRole('checkbox', { name: 'Flowers 1 work' })).toBeFocused()
  await button(page, 'Done').click()
  await expect(modal(page)).toHaveCount(0)

  await button(page, 'Saved').click()
  await expect(modal(page).getByRole('checkbox', { name: 'To see on Sunday 4 works' })).not.toBeChecked()
  await expect(modal(page).getByRole('checkbox', { name: 'With the kids 3 works' })).toBeChecked()
  await expect(modal(page).getByRole('checkbox', { name: 'Flowers 1 work' })).toBeChecked()
})

test('is accessible, closed and with each content', async ({ page }) => {
  test.slow()
  await expectAccessible(page)
  for (const name of ['Share', 'Save', 'The story']) {
    await button(page, name).click()
    await expect(modal(page)).toBeVisible()
    await expectAccessible(page, '[role=dialog]')
    await page.keyboard.press('Escape')
    await expect(modal(page)).toHaveCount(0)
  }
})
