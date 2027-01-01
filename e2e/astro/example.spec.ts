import type { Page } from '@playwright/test'
import { expect, expectAccessible, test } from '../use-cases/support'

const modal = (page: Page, name: string) => page.getByRole('dialog', { name, exact: true })
const work = (page: Page, name: string) => page.getByRole('main').getByRole('button', { name })
const myVisit = (page: Page) => page.getByRole('banner').getByRole('button')

test('plans a visit with modals of React and Vue', async ({ page }) => {
  /** Mostly for axe, which looks at every step in both themes. */
  test.setTimeout(40_000)
  await page.goto('', { waitUntil: 'networkidle' })
  await expectAccessible(page)

  for (const name of ['The Unicorn Rests in a Garden', 'Under the Wave off Kanagawa']) {
    await work(page, name).click()
    await expect(modal(page, name).locator(':focus')).toHaveCount(1)
    await modal(page, name).getByRole('button', { name: 'Add to my visit' }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(work(page, name)).toBeFocused()
  }
  await expect(myVisit(page)).toHaveText('My visit 2')

  await myVisit(page).click()
  const visit = modal(page, 'My visit')
  const stops = visit.getByRole('listitem')
  await expect(stops).toHaveText([/Under the Wave/, /The Unicorn/])
  await expectAccessible(page)

  await stops.last().getByRole('button').click()
  const unicorn = modal(page, 'The Unicorn Rests in a Garden')
  await expect(unicorn.locator(':focus')).toHaveCount(1)
  await expectAccessible(page)
  await page.keyboard.press('Escape')
  await expect(unicorn).toHaveCount(0)
  await expect(stops.last().getByRole('button')).toBeFocused()

  await page.keyboard.press('Enter')
  await unicorn.getByRole('button', { name: 'Remove from my visit' }).click()
  await expect(stops).toHaveText([/Under the Wave/])
  await expect(visit.locator(':focus').or(visit.and(page.locator(':focus')))).toHaveCount(1)

  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(myVisit(page)).toBeFocused()
})
