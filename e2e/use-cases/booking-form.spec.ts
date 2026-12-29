import type { Page } from '@playwright/test'
import { expect, expectAccessible, settled, test, visit } from './support'

const booking = (page: Page) => page.getByRole('dialog', { name: 'Book tickets' })
const question = (page: Page) => page.getByRole('dialog', { name: 'Keep this booking for later?' })
const heading = (page: Page, name: string) => booking(page).getByRole('heading', { name })
const button = (page: Page, name: string) => booking(page).getByRole('button', { name, exact: true })

/** The browsers run in different places. In this one it is half past ten on a Friday. */
test.use({ timezoneId: 'Europe/Amsterdam' })
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime('2026-06-12T08:30:00Z')
  await visit(page, 'booking-form')
})

/** What a click sets in motion starts to move a frame or two later. */
async function still(page: Page) {
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  await settled(page)
}

async function goToDetails(page: Page) {
  await page.getByRole('button', { name: 'Book tickets' }).click()
  await booking(page).getByText('13', { exact: true }).click()
  await booking(page).getByText('11:00').click()
  await button(page, 'Continue').click()
  await expect(heading(page, 'Who is coming?')).toBeFocused()
  await button(page, 'Continue').click()
  await expect(heading(page, 'Your details')).toBeFocused()
}

test('books with the keyboard alone', { tag: '@desktop' }, async ({ page }) => {
  await page.getByRole('button', { name: 'Book tickets' }).press('Enter')
  await expect(heading(page, 'When would you like to come?')).toBeFocused()
  await expect(booking(page)).toContainText('Step 1 of 4')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Space')
  for (const day of ['Saturday, June 13', 'Sunday, June 14', 'Tuesday, June 16']) {
    await page.keyboard.press('ArrowRight')
    await expect(page.getByRole('radio', { name: day })).toBeChecked()
  }
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Space')
  for (const time of ['11:00', '13:00']) {
    await page.keyboard.press('ArrowRight')
    await expect(page.getByRole('radio', { name: time })).toBeChecked()
  }

  await page.keyboard.press('Enter')
  await expect(heading(page, 'Who is coming?')).toBeFocused()
  await expect(heading(page, 'Who is coming?')).toHaveAccessibleDescription('Step 2 of 4')
  await button(page, 'More Adults').press('Enter')
  await button(page, 'More Under 18').press('Enter')
  await expect(booking(page)).toContainText('€36')
  await button(page, 'Continue').press('Enter')

  await expect(heading(page, 'Your details')).toBeFocused()
  await page.keyboard.press('Tab')
  await page.keyboard.type('Ada Lind')
  await page.keyboard.press('Tab')
  await page.keyboard.type('ada@example.com')
  await page.keyboard.press('Enter')

  await expect(heading(page, 'Look it over')).toBeFocused()
  await button(page, 'Change who').press('Enter')
  await expect(heading(page, 'Who is coming?')).toBeFocused()
  await button(page, 'Fewer Adults').press('Enter')
  await button(page, 'Continue').press('Enter')
  await expect(heading(page, 'Look it over')).toBeFocused()
  await button(page, 'Book 2 tickets').press('Enter')

  await expect(heading(page, 'See you on Saturday')).toBeFocused()
  for (const text of ['Sat, June 13', '13:00', '2 tickets', '1 adult, 1 under 18', 'Ada Lind'])
    await expect(booking(page).getByText(text, { exact: true }).filter({ visible: true })).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(booking(page)).toBeHidden()
  await expect(page.getByRole('button', { name: 'Book tickets' })).toBeFocused()
})

test('asks before it drops what was entered', { tag: '@desktop' }, async ({ page }) => {
  await goToDetails(page)
  const email = page.getByLabel('Email')
  await email.click()
  await page.keyboard.type('ada@')

  await page.keyboard.press('Escape')
  await expect(question(page).getByRole('button', { name: 'Keep for later' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(question(page)).toBeHidden()
  await expect(email).toBeFocused()
  await page.keyboard.type('exam')
  await button(page, 'Close').click()
  await question(page).getByRole('button', { name: 'Go on booking' }).click()
  await expect(email).toBeFocused()
  await page.keyboard.type('ple.com')

  await page.mouse.click(20, 400)
  await question(page).getByRole('button', { name: 'Keep for later' }).click()
  await expect(booking(page)).toBeHidden()
  await expect(page.getByRole('button', { name: 'Continue booking' })).toBeFocused()

  await page.getByRole('button', { name: 'Continue booking' }).click()
  await expect(heading(page, 'Your details')).toBeFocused()
  await expect(email).toHaveValue('ada@example.com')
  await page.keyboard.press('Escape')
  await question(page).getByRole('button', { name: 'Discard' }).click()
  await expect(booking(page)).toBeHidden()

  await page.getByRole('button', { name: 'Book tickets' }).click()
  await expect(heading(page, 'When would you like to come?')).toBeFocused()
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(booking(page)).toBeHidden()
})

test('says what is wrong with a field at that field', async ({ page }) => {
  await page.getByRole('button', { name: 'Book tickets' }).click()
  await button(page, 'Continue').click()
  await expect(page.getByRole('radio', { name: 'Friday 12 June' })).toBeFocused()
  await expect(page.getByRole('radiogroup', { name: /^12.+25 June$/ })).toHaveAccessibleDescription('Pick a day.')
  await booking(page).getByText('13', { exact: true }).click()
  await button(page, 'Continue').click()
  await expect(page.getByRole('radio', { name: '10:00' })).toBeFocused()
  await expect(page.getByRole('radiogroup', { name: 'Saturday 13 June' })).toHaveAccessibleDescription('Pick a time.')
  await booking(page).getByText('10:00').click()
  await button(page, 'Continue').click()
  await button(page, 'Continue').click()

  await page.getByLabel('Email').fill('ada')
  await page.getByLabel('Name').focus()
  await expect(page.getByLabel('Email')).toHaveAccessibleDescription('Enter an email address like ada@example.com.')
  await expect(page.getByLabel('Name')).toHaveAccessibleDescription('We print it on the tickets.')
  await page.getByLabel('Email').fill('ada@example.com')
  await expect(page.getByLabel('Email')).toHaveAccessibleDescription('We send the tickets here.')
  await button(page, 'Continue').click()
  await expect(page.getByLabel('Name')).toBeFocused()
  await expect(page.getByLabel('Name')).toHaveAccessibleDescription('Enter your name.')
})

test('goes back and forth faster than it moves', async ({ page }) => {
  await goToDetails(page)
  for (const name of ['Back', 'Continue', 'Back', 'Back', 'Continue', 'Continue', 'Back'])
    await button(page, name).dispatchEvent('click')
  await still(page)
  await expect(booking(page).getByRole('heading')).toHaveText(['Who is coming?'])
  await expect(heading(page, 'Who is coming?')).toBeFocused()
  const [box, step] = await page.locator('.steps__box, [data-place=here]').evaluateAll(boxes => boxes.map(box => box.clientHeight))
  expect(box).toBe(step)
})

test('is a sheet on a phone, and a swipe asks too', { tag: '@phone' }, async ({ page }) => {
  const sheet = page.locator('.steps__content')
  const { width, height } = page.viewportSize()!
  async function expectInPlace() {
    await still(page)
    const box = (await sheet.boundingBox())!
    expect([box.x, box.width, Math.round(box.y + box.height)]).toEqual([0, width, height])
    return box
  }
  /** With a mouse, which the library follows as well: only one of the browsers lets a test swipe. */
  async function swipeDown() {
    const { y } = await expectInPlace()
    await page.mouse.move(150, y + 30)
    await page.mouse.down()
    await page.mouse.move(150, y + 150, { steps: 5 })
    expect((await sheet.boundingBox())!.y).toBeCloseTo(y + 120, 0)
    await page.mouse.up()
  }

  await page.getByRole('button', { name: 'Book tickets' }).tap()
  await swipeDown()
  await expect(booking(page)).toBeHidden()

  await page.getByRole('button', { name: 'Book tickets' }).tap()
  await page.getByRole('radio', { name: 'Sunday, June 14' }).tap()
  await swipeDown()
  await question(page).getByRole('button', { name: 'Go on booking' }).tap()
  await expect(question(page)).toBeHidden()
  await expectInPlace()
  await expect(page.getByRole('radio', { name: 'Sunday, June 14' })).toBeChecked()
})

test('keeps the field above the keyboard of a phone', { tag: '@phone' }, async ({ page }) => {
  await goToDetails(page)
  await page.getByLabel('Email').tap()
  const bottom = await page.evaluate(() => {
    const height = innerHeight - 380
    Object.defineProperty(visualViewport, 'height', { get: () => height })
    visualViewport!.dispatchEvent(new Event('resize'))
    return height
  })
  const field = (await page.getByLabel('Email').boundingBox())!
  const go = (await button(page, 'Continue').boundingBox())!
  expect(field.y + field.height).toBeLessThan(go.y)
  expect(go.y + go.height).toBeLessThan(bottom)
})

test('is accessible at every step', async ({ page }) => {
  test.slow()
  async function check() {
    await still(page)
    await expectAccessible(page, '[role=dialog]')
  }

  await expectAccessible(page)
  await page.getByRole('button', { name: 'Book tickets' }).click()
  await button(page, 'Continue').click()
  await check()
  await booking(page).getByText('13', { exact: true }).click()
  await booking(page).getByText('11:00').click()
  await check()
  await button(page, 'Continue').click()
  await check()
  await button(page, 'Continue').click()
  await button(page, 'Continue').click()
  await check()
  await page.getByLabel('Name').fill('Ada Lind')
  await page.getByLabel('Email').fill('ada@example.com')
  await button(page, 'Close').click()
  await check()
  await question(page).getByRole('button', { name: 'Go on booking' }).click()
  await button(page, 'Continue').click()
  await check()
  await button(page, 'Book 1 ticket').click()
  await check()
  await expect(heading(page, 'See you on Saturday')).toBeFocused()
})
