import type { Page } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'
import { test as base, expect } from '@playwright/test'

export { expect }

export const test = base.extend({
  page: async ({ page }, use) => {
    const problems: string[] = []
    page.on('pageerror', error => problems.push(String(error)))
    page.on('console', message => ['error', 'warning'].includes(message.type()) && problems.push(message.text()))
    await use(page)
    expect(problems).toEqual([])
  },
})

export async function visit(page: Page, slug: string) {
  await page.goto(`?example=${slug}`, { waitUntil: 'networkidle' })
}

/** Waits until nothing moves any more, but for what never stops. */
export async function settled(page: Page) {
  await page.evaluate(() => Promise.allSettled(document.getAnimations()
    .filter(animation => animation.effect?.getComputedTiming().iterations !== Infinity)
    .map(animation => animation.finished)))
}

/** Without a theme, the page has the one of the system. */
function setTheme(page: Page, theme: string | undefined) {
  return page.evaluate((theme) => {
    if (theme)
      document.documentElement.dataset.theme = theme
    else
      delete document.documentElement.dataset.theme
  }, theme)
}

/** Runs axe on the page as it is now, or on a part of it, in both themes. */
export async function expectAccessible(page: Page, part = 'body') {
  const theme = await page.evaluate(() => document.documentElement.dataset.theme)
  for (const next of ['light', 'dark']) {
    await setTheme(page, next)
    await settled(page)
    const { violations } = await new AxeBuilder({ page }).include(part).analyze()
    expect(violations.map(({ id, nodes }) => `${next}: ${id} ${nodes.map(node => `${node.target} ${node.any[0]?.message ?? ''}`).join(' | ')}`)).toEqual([])
  }
  await setTheme(page, theme)
}
