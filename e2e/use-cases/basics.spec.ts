import type { Locator, Page } from '@playwright/test'
import { expect, expectAccessible, press, settled, test, touch, visit } from './support'

/** The button that opens each example, and what its modal is called. */
const examples = {
  'confirm-modal': ['Cancel visit', 'Cancel your visit?'],
  'use-modal': ['Cancel visit', 'Cancel your visit?'],
  'v-model': ['Cancel visit', 'Cancel your visit?'],
  'modal-id': ['Cancel visit', 'Cancel your visit?'],
  'modal-await-confirm': ['Remove Irises', 'Remove Irises?'],
  'modal-login-form': ['Sign in', 'Sign in to Atrium'],
  'modal-long-scroll': ['Visitor rules', 'Visitor rules'],
  'modal-fullscreen': ['Read the wall text', 'The Dance Class'],
  'modal-bottom': ['Filter', 'Filter'],
  'modal-nested': ['Change the time', 'When do you come?'],
  'modal-keep-alive': ['Write a note', 'A note to the museum'],
  'modal-drag-resize': ['Notes', 'Notes'],
  'native-dialog': ['Opening hours', 'Opening hours'],
  'modal-in-dialog': ['See the stops', 'Your tour'],
  'playground': ['Open the modal', 'Options'],
} as const

type Example = keyof typeof examples

const button = (within: Page | Locator, name: string) => within.getByRole('button', { name, exact: true })
const modal = (page: Page, name?: string) => page.getByRole('dialog', { name, exact: true })

/** Only Vue has a `v-model`. */
const addressOf = (slug: Example) => slug === 'v-model' && !test.info().project.name.startsWith('vue') ? 'open-state' : slug

async function opened(page: Page, name: string) {
  await expect(modal(page, name).locator(':focus')).toBeVisible()
  await settled(page)
  return modal(page, name)
}

async function open(page: Page, slug: Example) {
  const [opener, name] = examples[slug]
  await visit(page, addressOf(slug))
  await button(page, opener).press('Enter')
  return opened(page, name)
}

for (const slug of Object.keys(examples) as Example[]) {
  test(`${slug} opens, closes with Esc, gives the focus back, and is accessible`, async ({ page }) => {
    test.slow()
    const [opener] = examples[slug]
    await visit(page, addressOf(slug))
    await expectAccessible(page)
    await open(page, slug)
    await expectAccessible(page)
    await page.keyboard.press('Escape')
    await expect(modal(page)).toHaveCount(0)
    await expect(button(page, opener)).toBeFocused()
  })
}

/** Their buttons are at the end, and the first focus must not scroll there. */
for (const slug of ['confirm-modal', 'native-dialog', 'modal-in-dialog'] as const) {
  test(`${slug} starts at its title when large text makes it higher than the screen`, async ({ page }) => {
    const [opener, name] = examples[slug]
    await page.setViewportSize({ width: 390, height: 340 })
    await visit(page, slug)
    await page.addStyleTag({ content: 'html { font-size: 200% }' })
    await button(page, opener).press('Enter')
    await expect((await opened(page, name)).getByRole('heading', { name })).toBeInViewport({ ratio: 1 })
  })
}

test('confirm-modal starts on the button that does no harm, and does what the other one says', async ({ page }) => {
  const question = await open(page, 'confirm-modal')
  await expect(question).toHaveAccessibleDescription(/Friday, May 14/)
  await expect(button(question, 'Keep visit')).toBeFocused()
  await expect(button(question, 'Cancel visit')).toHaveClass(/danger/)
  await button(question, 'Cancel visit').click()
  await expect(modal(page)).toHaveCount(0)
  await expect(page.getByRole('status')).toHaveText('It is cancelled. Your money is on its way.')
  await expect(button(page, 'Book it again')).toBeFocused()
})

for (const slug of ['use-modal', 'v-model', 'modal-id'] as const) {
  test(`${slug} closes with each of its buttons`, async ({ page }) => {
    await button(await open(page, slug), 'Keep visit').click()
    await expect(modal(page)).toHaveCount(0)
    await button(page, 'Cancel visit').click()
    await button(modal(page), 'Cancel visit').click()
    await expect(modal(page)).toHaveCount(0)
  })
}

test('modal-await-confirm waits for the answer, and goes on with a yes and a no', async ({ page }) => {
  await button(await open(page, 'modal-await-confirm'), 'Keep it').click()
  const status = page.getByRole('status')
  await expect(status).toHaveText('Your list stays as it is.')
  await expect(page.getByRole('listitem')).toHaveCount(3)
  await button(page, 'Remove Irises').click()
  await button(modal(page), 'Remove').click()
  await expect(status).toHaveText('Irises is off your list.')
  await expect(page.getByRole('listitem')).toHaveCount(2)
  await expect(page.getByRole('heading', { name: 'Your list' })).toBeFocused()
  await button(page, 'Put everything back').click()
  await expect(page.getByRole('listitem')).toHaveCount(3)
})

test('modal-await-confirm does not lose a yes when it asks again before the last question is gone', async ({ page }) => {
  const question = await open(page, 'modal-await-confirm')
  await page.addStyleTag({ content: '.confirm-leave-active { transition-duration: 60s !important }' })
  await button(question, 'Remove').press('Enter')
  await expect(button(page, 'Remove Irises')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('status')).toHaveText('Irises is off your list.')
})

test('modal-login-form checks the fields, and keeps them when the server says no', async ({ page }) => {
  const form = await open(page, 'modal-login-form')
  const email = form.getByLabel('Email')
  await expect(email).toBeFocused()
  await email.fill('nobody')
  await page.keyboard.press('Enter')
  expect(await email.evaluate((input: HTMLInputElement) => input.validity.typeMismatch)).toBe(true)

  await email.fill('nobody@example.com')
  await form.getByLabel('Password').fill('secret')
  await page.keyboard.press('Enter')
  await expect(form.getByRole('alert')).toHaveText('We do not know this address.')
  await expect(email).toBeFocused()
  await expect(form.getByLabel('Password')).toHaveValue('secret')

  await email.fill('ada@example.com')
  await button(form, 'Sign in').click()
  await expect(modal(page)).toHaveCount(0)
  await expect(page.getByText('You are signed in as ada@example.com.')).toBeVisible()
  await expect(button(page, 'Sign out')).toBeFocused()
})

test('modal-long-scroll scrolls its text, while the title, the button and the page stay', async ({ page }) => {
  const rules = await open(page, 'modal-long-scroll')
  const last = rules.getByRole('heading', { name: 'Listen for the bell' })
  await expect(last).not.toBeInViewport()
  await page.keyboard.press('End')
  await expect(last).toBeInViewport()
  await expect(rules.getByRole('heading', { name: 'Visitor rules' })).toBeInViewport()
  await button(rules, 'Got it').press('End')
  await rules.getByRole('region').press('Home')
  await expect(last).not.toBeInViewport()
  expect(await page.evaluate(() => scrollY)).toBe(0)
  await button(rules, 'Got it').click()
  await expect(modal(page)).toHaveCount(0)
})

test('modal-fullscreen is as large as the screen, and its button stays in view', async ({ page }) => {
  await open(page, 'modal-fullscreen')
  expect(await page.locator('.wall-text').boundingBox()).toEqual({ x: 0, y: 0, ...page.viewportSize() })
  await page.setViewportSize({ width: 390, height: 440 })
  await page.keyboard.press('End')
  await expect(page.getByText('It is for an opera by Rossini.')).toBeInViewport({ ratio: 1 })
  await expect(button(modal(page), 'Close')).toBeInViewport({ ratio: 1 })
  await button(modal(page), 'Close').click()
  await expect(modal(page)).toHaveCount(0)
})

test('modal-bottom filters, and says how many works are left', async ({ page }) => {
  const sheet = await open(page, 'modal-bottom')
  await sheet.getByRole('group', { name: 'Period' }).getByText('1800s').click()
  await sheet.getByRole('group', { name: 'Place' }).getByText('East Wing').click()
  await button(sheet, 'Show 3 works').click()
  await expect(modal(page)).toHaveCount(0)
  await expect(page.getByRole('heading', { name: '3 works' })).toBeVisible()
  await expect(page.getByText('1800s, East Wing')).toBeVisible()
})

test('modal-bottom goes down with a finger', { tag: '@phone' }, async ({ page }) => {
  const sheet = await open(page, 'modal-bottom')
  const finger = await touch(page, sheet.getByRole('heading', { name: 'Filter' }))
  await finger.move(0, 180)
  await finger.up()
  await expect(modal(page)).toHaveCount(0)
})

test('modal-nested closes the topmost with Esc, and all of them with one button', async ({ page }) => {
  await open(page, 'modal-nested')
  await modal(page).getByText('14:00').click()
  await button(page, 'Coming as a group?').click()
  await opened(page, 'Group rate')
  await page.keyboard.press('Escape')
  await expect(modal(page, 'Group rate')).toHaveCount(0)
  await expect(button(page, 'Coming as a group?')).toBeFocused()
  await page.keyboard.press('Enter')
  await button(modal(page, 'Group rate'), 'Take the group rate').click()
  await expect(modal(page)).toHaveCount(0)
  await expect(page.getByText('You come at 14:00, with a group.')).toBeVisible()
  await expect(button(page, 'Change the time')).toBeFocused()
  await page.keyboard.press('Enter')
  await button(page, 'Drop the group rate').click()
  await button(page, 'Done').click()
  await expect(page.getByText('You come at 14:00.')).toBeVisible()
})

test('modal-keep-alive keeps a draft until it is sent', async ({ page }) => {
  const field = (await open(page, 'modal-keep-alive')).getByRole('textbox')
  await expect(field).toBeFocused()
  await field.fill('The hippo is much smaller than I thought.')
  await button(page, 'Later').click()
  await expect(modal(page)).toHaveCount(0)
  await button(page, 'Write a note').click()
  await expect(field).toHaveValue('The hippo is much smaller than I thought.')
  await button(page, 'Send').click()
  await expect(modal(page)).toHaveCount(0)
  await expect(page.getByRole('status')).toHaveText('Thank you. We read every note.')
  await button(page, 'Write a note').click()
  await expect(field).toHaveValue('')
})

test('modal-keep-alive leaves with its transition, and stays when it is opened again meanwhile', async ({ page }) => {
  const note = await open(page, 'modal-keep-alive')
  await note.getByRole('textbox').fill('The hippo is much smaller than I thought.')
  await page.addStyleTag({ content: '.note-leave-active { transition-duration: 60s !important }' })
  await button(note, 'Send').press('Enter')
  await expect(page.locator('.note__content.note-leave-active')).toBeVisible()
  await button(page, 'Write a note').press('Enter')
  await settled(page)
  await expect(modal(page)).toBeVisible()
})

test('modal-drag-resize moves and resizes, leaves the page in use, and comes back where it was', { tag: '@desktop' }, async ({ page, browserName }) => {
  const notes = await open(page, 'modal-drag-resize')
  const box = async () => (await page.locator('.notes__content').boundingBox())!
  await expect(notes.getByRole('textbox')).toBeFocused()
  const { x, y, width, height } = await box()

  const bar = await press(page, { x: x + 60, y: y + 20 })
  await bar.move(100, 60)
  await bar.up()
  expect(await box()).toEqual({ x: x + 100, y: y + 60, width, height })
  const larger = { width: width + 80, height: height + 40 }
  if (browserName === 'webkit') {
    /** The one for Linux has no grip to drag. This is what a browser does with one. */
    await page.locator('.notes__content').evaluate((element, { width, height }) => Object.assign(element.style, { width: `${width}px`, height: `${height}px` }), larger)
  }
  else {
    const grip = await press(page, { x: x + 100 + width - 4, y: y + 60 + height - 4 })
    await grip.move(80, 40)
    await grip.up()
  }
  expect(await box()).toEqual({ x: x + 100, y: y + 60, ...larger })
  await notes.getByRole('button', { name: 'Notes, move' }).press('ArrowRight')
  await page.keyboard.press('ArrowUp')
  const rest = { x: x + 116, y: y + 44, ...larger }
  expect(await box()).toEqual(rest)

  await button(page, 'Next work').click()
  await expect(page.getByRole('heading', { name: 'Wheat Field with Cypresses' })).toBeVisible()
  await button(notes, 'Close').click()
  await expect(modal(page)).toHaveCount(0)
  await button(page, 'Notes').click()
  await opened(page, 'Notes')
  expect(await box()).toEqual(rest)

  await page.setViewportSize({ width: 500, height: 300 })
  const inside = await box()
  expect(inside.x + inside.width).toBeLessThanOrEqual(500)
  expect(inside.y + inside.height).toBeLessThanOrEqual(300)
})

test('modal-drag-resize moves with a finger', { tag: '@phone' }, async ({ page }) => {
  const notes = (await open(page, 'modal-drag-resize')).locator('.notes__content')
  const { x, y } = (await notes.boundingBox())!
  const finger = await touch(page, { x: x + 60, y: y + 20 })
  await finger.move(60, 120)
  await finger.up()
  expect(await notes.boundingBox()).toMatchObject({ x: x + 60, y: y + 120 })
})

test('native-dialog tells which button closed it, and forgets that the next time', async ({ page }) => {
  await button(await open(page, 'native-dialog'), 'Remind me').click()
  await expect(modal(page)).toHaveCount(0)
  const status = page.getByRole('status')
  await expect(status).toHaveText('We remind you 30 minutes before we close.')
  await button(page, 'Opening hours').click()
  await button(modal(page), 'No, thanks').click()
  await expect(status).toHaveText('We are open six days a week.')

  expect(await page.locator('.hours-dialog').evaluate((dialog: HTMLDialogElement) => dialog.returnValue)).toBe('')

  await button(page, 'Opening hours').click()
  await opened(page, 'Opening hours')
  await page.mouse.click(5, 5)
  await expect(modal(page)).toHaveCount(0)
})

test('modal-in-dialog asks on top of the dialog, and leaves it open', async ({ page }) => {
  const tour = await open(page, 'modal-in-dialog')
  await button(tour, 'Remove all stops').click()
  await opened(page, 'Remove all stops?')
  await page.keyboard.press('Escape')
  await expect(modal(page, 'Remove all stops?')).toHaveCount(0)
  await expect(tour.getByRole('listitem')).toHaveCount(3)
  await expect(button(tour, 'Remove all stops')).toBeFocused()

  await page.keyboard.press('Enter')
  await button(modal(page, 'Remove all stops?'), 'Remove all').click()
  await expect(modal(page, 'Remove all stops?')).toHaveCount(0)
  await expect(tour).toContainText('No stops yet.')
  await expect(button(tour, 'Put them back')).toBeFocused()
})

test('playground changes the modal while it is open', async ({ page }) => {
  const options = await open(page, 'playground')
  await expect(page.locator('.vfm__overlay')).toHaveCount(1)
  await options.getByLabel('hideOverlay').check()
  await expect(page.locator('.vfm__overlay')).toHaveCount(0)

  await options.getByLabel('focusTrap').uncheck()
  await settled(page)
  await button(options, 'Close').press('Tab')
  await expect(options.locator(':focus')).toHaveCount(0)

  await options.getByLabel('escToClose').uncheck()
  await settled(page)
  await page.keyboard.press('Escape')
  await options.getByLabel('background').selectOption('interactive')
  await button(page, 'Close the modal').click()
  await expect(modal(page)).toHaveCount(0)

  await button(page, 'Open the modal').click()
  await button(options, 'Reset').click()
  await expect(options.getByLabel('escToClose')).toBeChecked()
  await options.getByLabel('overlayBehavior').selectOption('persist')
  await button(options, 'Open another').click()
  await expect(modal(page, 'Another modal')).toBeVisible()
  await expect(page.locator('.vfm__overlay').filter({ visible: true })).toHaveCount(2)
})
