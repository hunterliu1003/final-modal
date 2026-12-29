import type { Page } from '@playwright/test'
import { expect, expectAccessible, test, visit } from './support'

const palette = (page: Page) => page.getByRole('dialog', { name: 'Command palette' })
const active = (page: Page) => palette(page).getByRole('option', { selected: true })

test.beforeEach(({ page }) => visit(page, 'command-palette'))

test('opens with the keyboard, runs what the arrows pick, and gives the focus back', { tag: '@desktop' }, async ({ page }) => {
  const work = page.getByRole('button', { name: /^Irises Vincent/ })
  await work.press('Enter')
  await page.keyboard.press('ControlOrMeta+k')
  await expect(page.getByRole('combobox')).toBeFocused()
  await expect(active(page)).toHaveText('Move to a room')

  await page.keyboard.press('ArrowUp')
  await expect(active(page)).toHaveText('Theme')
  await expect(active(page)).toBeInViewport({ ratio: 1 })
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await expect(active(page)).toHaveText('Add to favorites')
  await expect(page.getByRole('combobox')).toHaveAttribute('aria-activedescendant', await active(page).getAttribute('id') as string)

  await page.keyboard.press('Enter')
  await expect(palette(page)).toHaveCount(0)
  await expect(page.getByRole('status')).toHaveText('Added Irises to favorites')
  await expect(work).toBeFocused()
})

test('goes into a submenu, and Esc goes back before it closes', { tag: '@desktop' }, async ({ page }) => {
  await page.getByRole('button', { name: /^Irises Vincent/ }).click()
  await page.keyboard.press('ControlOrMeta+k')
  await page.keyboard.press('Enter')
  await expect(active(page)).toHaveText('North Hall 1')
  await page.keyboard.press('Escape')
  await expect(active(page)).toHaveText('Move to a room')
  await page.keyboard.press('Enter')
  await page.keyboard.type('stor')
  await page.keyboard.press('Enter')
  await expect(palette(page)).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^Irises Vincent/ })).toContainText('Storage')

  await page.keyboard.press('ControlOrMeta+k')
  await expect(active(page)).toHaveText('Move to a room')
  await page.keyboard.press('Escape')
  await expect(palette(page)).toHaveCount(0)
})

test('finds a work by its artist, a command by the start of its words, and one inside another', async ({ page }) => {
  await page.getByRole('button', { name: 'Search the collection' }).click()
  const input = page.getByRole('combobox')
  await input.fill('korin')
  await expect(active(page)).toContainText('Irises at Yatsuhashi')
  await expect(palette(page).getByRole('option')).toHaveCount(1)
  await input.fill('dar')
  await expect(active(page)).toContainText('Dark')
  await input.fill('nothing like it')
  await expect(palette(page)).toContainText('Nothing matches “nothing like it”')
  await page.keyboard.press('Enter')
  await expect(palette(page)).toBeVisible()
})

test('works by touch', { tag: '@phone' }, async ({ page }) => {
  await page.getByRole('button', { name: 'Search the collection' }).tap()
  await palette(page).getByRole('option', { name: /^Sudden Shower/ }).tap()
  await expect(palette(page)).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^Sudden Shower/ })).toHaveAttribute('aria-pressed', 'true')

  await page.getByRole('button', { name: 'Search the collection' }).tap()
  await palette(page).getByRole('option', { name: 'Theme' }).tap()
  await palette(page).getByRole('option', { name: 'Dark' }).tap()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

test('is accessible, closed and open', async ({ page }) => {
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Search the collection' }).click()
  await expect(palette(page)).toBeVisible()
  await expectAccessible(page, '[role=dialog]')
})
