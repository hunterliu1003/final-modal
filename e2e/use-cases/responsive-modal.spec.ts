import type { FrameLocator, Page } from '@playwright/test'
import { expect, expectAccessible, press, settled, test, touch, visit } from './support'

const button = (app: Page | FrameLocator, name: string) => app.getByRole('button', { name, exact: true })
const modal = (page: Page, name?: string) => page.getByRole('dialog', { name })
const content = (page: Page) => modal(page).locator('.responsive-modal__content')
const top = async (page: Page) => Math.round((await content(page).boundingBox())!.y)

/** A sheet touches the bottom edge and both sides, a dialog has the same room at opposite sides. */
async function form(page: Page) {
  const box = (await content(page).boundingBox())!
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

/** From a button: anywhere else in a dialog, a mouse selects text. */
async function swipeWithMouse(page: Page) {
  const mouse = await press(page, button(page, 'Close'))
  await mouse.move(0, 180)
  await mouse.up()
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
  const scrolling = await touch(page, end)
  await scrolling.move(0, 180)
  expect(await top(page)).toBe(rest)
  await scrolling.up()
  await expect(modal(page)).toBeVisible()

  const finger = await touch(page, modal(page).getByRole('heading', { name: 'The hunt for the unicorn' }))
  await finger.move(0, 180)
  expect(await top(page)).toBe(rest + 180)
  await finger.up()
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

test('copies in a frame of another origin, too, where the clipboard is blocked', async ({ page, context }) => {
  /** Not the page of the test, which takes what Chromium says about that for a problem. */
  const outside = await context.newPage()
  await outside.setContent(`<iframe src="${page.url()}" title="Example" style="width: 100%; height: 600px"></iframe><textarea></textarea>`)
  const app = outside.frameLocator('iframe')
  await button(app, 'Share').click()
  await button(app, 'Copy link').click()
  await expect(app.getByRole('status').filter({ hasText: 'Copied' })).toHaveCount(1)

  const field = outside.locator('textarea')
  await field.press('ControlOrMeta+V')
  await expect(field).toHaveValue('https://atrium.example/unicorn')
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

test('comes in without scrolling the page around a frame', { tag: '@phone' }, async ({ page }) => {
  await page.setContent(`<iframe src="${page.url()}&framed" title="Example" style="width: 100%; height: 600px; margin-block: 100px 2000px; border: 0"></iframe>`)
  const app = page.frameLocator('iframe')
  await expect(button(app, 'Share')).toBeVisible()
  await page.evaluate(() => scrollTo(0, 60))

  /** Only the event: Playwright itself scrolls to what it presses. */
  await button(app, 'Share').dispatchEvent('click')
  await expect(app.getByRole('dialog').locator('.responsive-modal__body')).toBeFocused()
  expect(await page.evaluate(() => scrollY)).toBe(60)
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
