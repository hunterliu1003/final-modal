import type { Page } from '@playwright/test'
import { expect, expectAccessible, settled, test, touch, visit } from './support'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const panel = (page: Page, name?: string) => page.getByRole('dialog', { name })
const title = (page: Page, name: string) => panel(page, name).getByRole('heading', { name, exact: true })

/** Waits until a panel is in its place, and has the focus. */
async function arrived(page: Page, name: string) {
  await expect(title(page, name)).toBeInViewport({ ratio: 1, timeout: 10_000 })
  await settled(page)
}

/** With €90.00 in it. */
async function openBag(page: Page) {
  await button(page, 'Add to bag The Great Wave').click()
  await button(page, 'Add to bag William the hippo').click()
  await button(page, 'Bag, 2 items').click()
  await arrived(page, 'Your bag')
}

async function openPayment(page: Page) {
  await openBag(page)
  await button(page, 'Check out').click()
  await arrived(page, 'Payment')
}

async function swipeRight(page: Page, name: string) {
  const finger = await touch(page, title(page, name))
  await finger.move(200, 0)
  await finger.up()
}

/** Each payment takes two seconds. */
test.slow()
test.beforeEach(({ page }) => visit(page, 'checkout'))

test('goes from the shop to a paid order and back with the keyboard alone', { tag: '@desktop' }, async ({ page }) => {
  await button(page, 'Add to bag The Great Wave').press('Enter')
  await expect(page.getByRole('status')).toHaveText('The Great Wave added. 1 item in the bag.')
  await button(page, 'Add to bag William the hippo').press('Enter')
  await button(page, 'Bag, 2 items').press('Enter')
  await arrived(page, 'Your bag')
  await button(page, 'Check out').press('Enter')
  await arrived(page, 'Payment')

  await page.getByLabel('Name', { exact: true }).press('Enter')
  await expect(button(page, 'Paying')).toBeFocused()
  await expect(panel(page, 'Payment').getByRole('status')).toHaveText('Paying. One moment, please.')

  await arrived(page, 'Order confirmed')
  await expect(panel(page, 'Order confirmed')).toContainText(/Total\s*€96\.00/)
  await button(page, 'Back to the shop').press('Enter')
  await expect(panel(page)).toHaveCount(0)
  await expect(button(page, 'Bag, empty')).toBeFocused()
})

test('has the panel below step back, and Esc closes one after the other', { tag: '@desktop' }, async ({ page }) => {
  const left = async () => Math.round((await title(page, 'Your bag').boundingBox())!.x)
  await openBag(page)
  const front = await left()

  await button(page, 'Check out').click()
  await arrived(page, 'Payment')
  expect(await left()).toBeLessThan(front - 10)

  await page.keyboard.press('Escape')
  await expect(panel(page, 'Payment')).toHaveCount(0)
  await expect(button(page, 'Check out')).toBeFocused()
  await expect.poll(left).toBe(front)

  await page.keyboard.press('Escape')
  await expect(panel(page)).toHaveCount(0)
  await expect(button(page, 'Bag, 2 items')).toBeFocused()
})

test('stays open while it pays, whatever somebody tries', async ({ page, isMobile }) => {
  await openPayment(page)
  /** The two seconds of the payment last until the test says so. */
  await page.evaluate(() => {
    const { setTimeout } = window
    window.setTimeout = ((run: () => void, ms: number) => ms === 2000 ? addEventListener('paid', run) : setTimeout(run, ms)) as typeof setTimeout
  })
  await button(page, 'Pay €96.00').click()

  await page.keyboard.press('Escape')
  await panel(page, 'Payment').getByRole('button', { name: 'Close' }).click()
  await page.mouse.click(5, 300)
  if (isMobile)
    await swipeRight(page, 'Payment')
  await expectAccessible(page, '[role=dialog]')
  await expect(button(page, 'Paying')).toBeInViewport({ ratio: 0.99 })

  await page.evaluate(() => dispatchEvent(new Event('paid')))
  await arrived(page, 'Order confirmed')
})

test('says when a card is declined, and takes the other one', async ({ page }) => {
  await openPayment(page)
  const alert = panel(page, 'Payment').getByRole('alert')
  await page.getByRole('radio', { name: 'Test card 0002' }).check()
  await button(page, 'Pay €96.00').click()
  await expect(alert).toContainText('This card was declined')
  await expect(alert).toBeInViewport({ ratio: 0.99 })

  await page.getByRole('radio', { name: 'Test card 4242' }).check()
  await expect(alert).toBeEmpty()
  await page.getByRole('radio', { name: 'Express' }).check()
  await button(page, 'Pay €104.00').click()
  await expect(panel(page, 'Order confirmed')).toContainText(/Express shipping\s*€14\.00/)
})

test('adds up the bag, and keeps the focus in it when a line goes', { tag: '@desktop' }, async ({ page }) => {
  await openBag(page)
  const status = panel(page, 'Your bag').getByRole('status')
  await page.getByRole('group', { name: 'Quantity of The Great Wave' }).getByRole('button', { name: 'One more' }).press('Enter')
  await expect(status).toHaveText('3 items, €148.00')

  await button(page, 'Remove The Great Wave').press('Enter')
  /** The focus is on the next line by then, which has to stay. */
  await page.keyboard.press('Enter')
  await expect(status).toHaveText('1 item, €32.00')
  await expect(button(page, 'Remove William the hippo')).toBeFocused()
  await button(page, 'Remove William the hippo').press('Enter')
  await expect(status).toHaveText('Your bag is empty.')
  await expect(button(page, 'Look around')).toBeFocused()

  await page.keyboard.press('Enter')
  await expect(panel(page)).toHaveCount(0)
  await expect(button(page, 'Bag, empty')).toBeFocused()
})

test('gives way to a swipe one panel at a time', { tag: '@phone' }, async ({ page }) => {
  await openPayment(page)
  await swipeRight(page, 'Payment')
  await expect(panel(page, 'Payment')).toHaveCount(0)
  await arrived(page, 'Your bag')
  await swipeRight(page, 'Your bag')
  await expect(panel(page)).toHaveCount(0)
})

test('takes a double click for one', { tag: '@desktop' }, async ({ page }) => {
  await openBag(page)
  const { x, y, width } = (await button(page, 'Check out').boundingBox())!
  /** The panel comes in from the right: the second click hits its button there, and its overlay at the other end. */
  for (const end of [x + 20, x + width - 20]) {
    await page.mouse.click(end, y + 20)
    await page.waitForTimeout(120)
    await page.mouse.down({ clickCount: 2 })
    await page.mouse.up({ clickCount: 2 })
    await arrived(page, 'Payment')
    await expect(button(page, 'Pay €96.00')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(panel(page, 'Payment')).toHaveCount(0)
  }
})

test('is accessible, from the shop to the payment', async ({ page }) => {
  await expectAccessible(page)
  await button(page, 'Bag, empty').click()
  await arrived(page, 'Your bag')
  await expectAccessible(page, '[role=dialog]')
  await button(page, 'Look around').click()

  await openBag(page)
  await expectAccessible(page, '[role=dialog]')
  await button(page, 'Check out').click()
  await arrived(page, 'Payment')
  await expectAccessible(page, '[role=dialog]')
})

test('is accessible when a card is declined, and once it is paid', async ({ page }) => {
  await openPayment(page)
  await page.getByRole('radio', { name: 'Test card 0002' }).check()
  await button(page, 'Pay €96.00').click()
  await expect(panel(page, 'Payment').getByRole('alert')).toContainText('declined')
  await expectAccessible(page, '[role=dialog]')
  await page.getByRole('radio', { name: 'Test card 4242' }).check()
  await button(page, 'Pay €96.00').click()
  await arrived(page, 'Order confirmed')
  await expectAccessible(page)
})
