import type { Page } from '@playwright/test'
import { expect, expectAccessible, settled, test, visit } from './support'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const panel = (page: Page, name?: string) => page.getByRole('dialog', { name })
const title = (page: Page, name: string) => panel(page, name).getByRole('heading', { name, exact: true })

/** Waits until a panel is in its place, and has the focus. */
async function arrived(page: Page, name: string) {
  await expect(title(page, name)).toBeInViewport({ ratio: 1, timeout: 10_000 })
  await settled(page)
}

/** With $90.00 in it. */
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

/** Playwright only taps. */
async function swipeRight(page: Page, name: string) {
  for (const [type, x] of [['touchstart', 60], ['touchmove', 90], ['touchmove', 170], ['touchmove', 260]] as const) {
    const touches = [{ identifier: 0, clientX: x, clientY: 40 }]
    await title(page, name).dispatchEvent(type, { touches, targetTouches: touches, changedTouches: touches })
  }
  await title(page, name).dispatchEvent('touchend')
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
  await expect(panel(page, 'Order confirmed')).toContainText(/Total\s*\$96\.00/)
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
  await button(page, 'Pay $96.00').click()

  await page.keyboard.press('Escape')
  await panel(page, 'Payment').getByRole('button', { name: 'Close' }).click()
  await page.mouse.click(5, 300)
  if (isMobile)
    await swipeRight(page, 'Payment')
  await expectAccessible(page, '[role=dialog]')
  await expect(button(page, 'Paying')).toBeInViewport({ ratio: 1 })

  await page.evaluate(() => dispatchEvent(new Event('paid')))
  await arrived(page, 'Order confirmed')
})

test('says when a card is declined, and takes the other one', async ({ page }) => {
  await openPayment(page)
  const alert = panel(page, 'Payment').getByRole('alert')
  await page.getByText('Test card 0002').click()
  await button(page, 'Pay $96.00').click()
  await expect(alert).toContainText('This card was declined')
  await expect(alert).toBeInViewport({ ratio: 1 })

  await page.getByText('Test card 4242').click()
  await expect(alert).toBeEmpty()
  await page.getByText('Express').click()
  await button(page, 'Pay $104.00').click()
  await expect(panel(page, 'Order confirmed')).toContainText(/Express shipping\s*\$14\.00/)
})

test('adds up the bag, and keeps the focus in it when a line goes', { tag: '@desktop' }, async ({ page }) => {
  await openBag(page)
  const status = panel(page, 'Your bag').getByRole('status')
  await page.getByRole('group', { name: 'Quantity of The Great Wave' }).getByRole('button', { name: 'One more' }).press('Enter')
  await expect(status).toHaveText('3 items, $148.00')

  await button(page, 'Remove The Great Wave').press('Enter')
  /** The focus is on the next line by then, which has to stay. */
  await page.keyboard.press('Enter')
  await expect(status).toHaveText('1 item, $32.00')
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
  /** Where the panel that comes in from the right covers the button last. */
  const { x, y } = (await button(page, 'Check out').boundingBox())!
  await page.mouse.click(x + 20, y + 20)
  await page.waitForTimeout(60)
  await page.mouse.click(x + 20, y + 20, { clickCount: 2 })
  await arrived(page, 'Payment')
  await expect(button(page, 'Pay $96.00')).toBeVisible()
})

test('is accessible in every other state', async ({ page }) => {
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

  await page.getByText('Test card 0002').click()
  await button(page, 'Pay $96.00').click()
  await expect(panel(page, 'Payment').getByRole('alert')).toContainText('declined')
  await expectAccessible(page, '[role=dialog]')
  await page.getByText('Test card 4242').click()
  await button(page, 'Pay $96.00').click()
  await arrived(page, 'Order confirmed')
  await expectAccessible(page)
})
