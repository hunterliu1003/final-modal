import type { Page } from '@playwright/test'
import { expect, test } from '../use-cases/support'

const modal = (page: Page, name: string) => page.getByRole('dialog', { name, exact: true })
const opener = (scope: Page | ReturnType<typeof modal>, name: string) => scope.getByRole('button', { name: `Open ${name}`, exact: true })
const isLocked = (page: Page) => page.evaluate(() => getComputedStyle(document.body).overflow === 'hidden')

async function visit(page: Page, path: string) {
  await page.goto(path, { waitUntil: 'networkidle' })
  /** Vue before 3.5.47 took it for the modal that Astro drops from the page, and removed it. */
  await expect(page.getByRole('main')).toBeVisible()
}

/** Only once it has the focus do keys reach a modal. */
async function arrived(page: Page, name: string) {
  await expect(modal(page, name)).toBeVisible()
  await expect(modal(page, name).locator(':focus')).toHaveCount(1)
}

for (const [path, what] of [['mixed', 'Vue, React and Vue'], ['copies', 'two copies of Vue, and React']]) {
  test(`stacks the modals of ${what}`, async ({ page }) => {
    await visit(page, path)
    await opener(page, 'first').click()
    await opener(modal(page, 'first'), 'second').click()
    await opener(modal(page, 'second'), 'third').click()
    await arrived(page, 'third')

    const levels = await page.getByRole('dialog').evaluateAll(roots => roots.map(root => [root.getAttribute('aria-label'), (root as HTMLElement).style.zIndex]))
    expect(Object.fromEntries(levels)).toEqual({ first: '1000', second: '1002', third: '1004' })
    await expect(page.locator('.vfm__overlay').filter({ visible: true })).toHaveCount(1)

    for (const key of ['Tab', 'Tab', 'Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab']) {
      await page.keyboard.press(key)
      await expect(modal(page, 'third').locator(':focus')).toHaveCount(1)
    }

    for (const [name, below] of [['third', 'second'], ['second', 'first']]) {
      await page.keyboard.press('Escape')
      await expect(modal(page, name)).toHaveCount(0)
      await expect(opener(modal(page, below), name)).toBeFocused()
      expect(await isLocked(page)).toBe(true)
    }
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(opener(page, 'first')).toBeFocused()
    expect(await isLocked(page)).toBe(false)
  })
}

for (const framework of ['React', 'Vue']) {
  test(`opens a modal of ${framework} from code, in a container that is an island of its own`, async ({ page }) => {
    await visit(page, 'containers')
    await opener(page, `from ${framework}`).click()
    await arrived(page, `from ${framework}`)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })

  test(`has a modal of ${framework} with content of the page open from the start`, async ({ page }) => {
    await visit(page, framework.toLowerCase())
    await arrived(page, 'modal')
    await expect(modal(page, 'modal')).toContainText('Text of the page')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    expect(await isLocked(page)).toBe(false)
  })

  test(`takes an open modal of ${framework} along with its page`, async ({ page }) => {
    await visit(page, 'router/a')
    await page.getByRole('link').click()
    await expect(page).toHaveURL('router/b')
    await opener(page, framework).click()
    await arrived(page, framework)

    await page.goBack()
    await expect(page).toHaveURL('router/a')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    expect(await isLocked(page)).toBe(false)

    await opener(page, framework).click()
    await arrived(page, framework)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })

  test(`keeps a modal of ${framework} open in an island that Astro keeps`, async ({ page }) => {
    const name = `${framework} in place`
    await visit(page, 'router/a')
    await page.getByRole('link').click()
    await expect(page).toHaveURL('router/b')
    await opener(page, name).click()
    await arrived(page, name)

    await page.goBack()
    await expect(page).toHaveURL('router/a')
    await arrived(page, name)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })

  for (const name of [`${framework} of a module`, `${framework} that is kept`]) {
    test(`closes ${name} before Astro changes the page, which it would outlive`, async ({ page }) => {
      await visit(page, 'closing/a')
      await page.getByRole('link').click()
      await expect(page).toHaveURL('closing/b')
      await opener(page, name).click()
      await arrived(page, name)

      await page.goBack()
      await expect(page).toHaveURL('closing/a')
      await expect(page.getByRole('dialog')).toHaveCount(0)
      expect(await isLocked(page)).toBe(false)

      await opener(page, name).click()
      await arrived(page, name)
      await page.keyboard.press('Escape')
      await expect(page.getByRole('dialog')).toHaveCount(0)
    })
  }
}

test.describe('without scripts', () => {
  test.use({ javaScriptEnabled: false })

  test('shows a modal of React that is open from the start', async ({ page }) => {
    await page.goto('react')
    await expect(modal(page, 'modal')).toBeVisible()
  })
})
