import type { Page } from '@playwright/test'
import { expect, expectAccessible, rest, settled, test, touch, visit } from './support'

const booking = (page: Page) => page.getByRole('dialog', { name: 'Book tickets' })
const question = (page: Page) => page.getByRole('dialog', { name: 'Keep this booking for later?' })
const heading = (page: Page, name: string) => booking(page).getByRole('heading', { name })
const button = (page: Page, name: string) => booking(page).getByRole('button', { name, exact: true })

/** The browsers run in different places. In this one it is half past ten on a Friday. */
test.use({ timezoneId: 'Europe/Amsterdam' })
test.beforeEach(async ({ page }) => {
  /** Not a fixed time: by a clock that stands still, Vue takes the listener of a button for newer than the click on it. */
  await page.clock.setSystemTime('2026-06-12T08:30:00Z')
  await visit(page, 'booking-form')
})

/** The dialog takes a press for the second one of a double one until the step has arrived. */
async function arrived(page: Page, name: string) {
  await expect(heading(page, name)).toBeFocused()
  await settled(page)
}

async function goToTickets(page: Page) {
  await page.getByRole('button', { name: 'Book tickets' }).click()
  await page.getByRole('radio', { name: 'Saturday, June 13' }).check()
  await page.getByRole('radio', { name: '11:00' }).check()
  await button(page, 'Continue').click()
  await arrived(page, 'Who is coming?')
}

async function goToDetails(page: Page) {
  await goToTickets(page)
  await button(page, 'Continue').click()
  await arrived(page, 'Your details')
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
  await expect(page.getByRole('radiogroup', { name: 'Saturday, June 13' })).toBeVisible()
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

  await expect(heading(page, 'See you on Saturday, June 13')).toBeFocused()
  for (const text of ['Sat, June 13', '13:00', '2 tickets', '1 adult, 1 under 18', 'Ada Lind'])
    await expect(booking(page).getByText(text, { exact: true }).filter({ visible: true })).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(booking(page)).toBeHidden()
  await expect(page.getByRole('button', { name: 'Book tickets' })).toBeFocused()
  await expect(page.getByText('We expect you on Saturday, June 13 at 13:00.')).toBeVisible()
})

test('takes a double tap for one', { tag: '@phone' }, async ({ page }) => {
  const steps = booking(page).getByRole('heading')
  async function tapTwice(name: string) {
    const { x, y, width, height } = (await button(page, name).boundingBox())!
    const tap = () => page.touchscreen.tap(x + width / 2, y + height / 2)
    /** Both at once: a slow machine makes two single ones of them otherwise. */
    await Promise.all([tap(), tap()])
    await settled(page)
  }
  await goToDetails(page)
  await page.getByLabel('Name').fill('Ada Lind')
  await page.getByLabel('Email').fill('ada@example.com')
  /** The button stays where it is, and means the next thing. */
  await tapTwice('Continue')
  await expect(steps).toHaveText('Look it over')
  await tapTwice('Book 1 ticket')
  await expect(steps).toHaveText('See you on Saturday, June 13')
})

test('has times that are still to come, and one to eight tickets', { tag: '@desktop' }, async ({ page }) => {
  const times = booking(page).getByRole('radiogroup', { name: /day, June/ }).getByRole('radio')
  await page.getByRole('button', { name: 'Book tickets' }).click()
  await page.getByRole('radio', { name: 'Friday, June 12' }).check()
  await expect(times.first()).toHaveAccessibleName('11:00')
  await page.keyboard.press('Escape')
  await question(page).getByRole('button', { name: 'Discard' }).click()

  await goToTickets(page)
  await button(page, 'Fewer Adults').press('Enter')
  await button(page, 'Fewer Under 18').press('Enter')
  await expect(booking(page)).toContainText(/€18\s*1 ticket/)
  for (let press = 0; press < 8; press++)
    await button(page, 'More Adults').press('Enter')
  await expect(booking(page)).toContainText(/€144\s*8 tickets/)

  await page.keyboard.press('Escape')
  await question(page).getByRole('button', { name: 'Keep for later' }).click()
  await expect(booking(page)).toBeHidden()
  await page.clock.setSystemTime('2026-06-13T10:30:00Z')
  await page.getByRole('button', { name: 'Continue booking' }).click()
  await arrived(page, 'When would you like to come?')
  await expect(page.getByRole('radio', { checked: true })).toHaveAccessibleName('Saturday, June 13')
  await expect(times.first()).toHaveAccessibleName('13:00')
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
  await expect(email).toHaveAccessibleDescription('We send the tickets here.')
  await page.keyboard.type('exam')
  await button(page, 'Close').click()
  await question(page).getByRole('button', { name: 'Go on booking' }).click()
  await expect(button(page, 'Close')).toBeFocused()
  await expect(email).toHaveValue('ada@exam')
  await email.fill('ada@example.com')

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
  await expect(page.getByRole('radio', { name: 'Friday, June 12' })).toBeFocused()
  await expect(page.getByRole('radiogroup', { name: /^June 12.+25$/ })).toHaveAccessibleDescription('Pick a day.')
  await page.getByRole('radio', { name: 'Saturday, June 13' }).check()
  await button(page, 'Continue').click()
  await expect(page.getByRole('radio', { name: '10:00' })).toBeFocused()
  await expect(page.getByRole('radiogroup', { name: 'Saturday, June 13' })).toHaveAccessibleDescription('Pick a time.')
  await page.getByRole('radio', { name: '10:00' }).check()
  await button(page, 'Continue').click()
  await arrived(page, 'Who is coming?')
  await button(page, 'Continue').click()
  await arrived(page, 'Your details')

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
  await settled(page)
  await expect(booking(page).getByRole('heading')).toHaveText(['Who is coming?'])
  await expect(heading(page, 'Who is coming?')).toBeFocused()
  const [box, step] = await page.locator('.steps__box, [data-place=here]').evaluateAll(boxes => boxes.map(box => box.clientHeight))
  expect(box).toBe(step)
})

test('is a sheet on a phone, and a swipe asks too', { tag: '@phone' }, async ({ page }) => {
  const sheet = page.locator('.steps__content')
  const { width, height } = page.viewportSize()!
  async function expectInPlace() {
    await settled(page)
    await rest(sheet)
    const box = (await sheet.boundingBox())!
    expect([box.x, box.width, Math.round(box.y + box.height)]).toEqual([0, width, height])
    return box
  }
  async function swipeDown() {
    const { y } = await expectInPlace()
    const finger = await touch(page, { x: 150, y: y + 30 })
    await finger.move(0, 120)
    expect((await sheet.boundingBox())!.y).toBeCloseTo(y + 120, 0)
    await finger.up()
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
  /** So little that the sheet has to scroll as well. */
  const bottom = 320
  await page.evaluate((height) => {
    Object.defineProperty(visualViewport, 'height', { get: () => height })
    visualViewport!.dispatchEvent(new Event('resize'))
  }, bottom)
  const field = (await page.getByLabel('Email').boundingBox())!
  const go = (await button(page, 'Continue').boundingBox())!
  expect(field.y + field.height).toBeLessThan(go.y)
  expect(go.y + go.height).toBeLessThan(bottom)
})

test('is accessible at every step', async ({ page }) => {
  test.slow()
  const check = () => expectAccessible(page, '[role=dialog]')

  await expectAccessible(page)
  await page.getByRole('button', { name: 'Book tickets' }).click()
  await button(page, 'Continue').click()
  await check()
  await page.getByRole('radio', { name: 'Saturday, June 13' }).check()
  await page.getByRole('radio', { name: '11:00' }).check()
  await check()
  await button(page, 'Continue').click()
  await check()
  await button(page, 'Continue').click()
  await arrived(page, 'Your details')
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
  await expect(heading(page, 'See you on Saturday, June 13')).toBeFocused()
})
