import type { Page } from '@playwright/test'
import { expect, expectAccessible, settled, test, touch, visit } from './support'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const panel = (page: Page, name?: string) => page.getByRole('dialog', { name })
const title = (page: Page, name: string) => panel(page, name).getByRole('heading', { name, exact: true })

/** Waits until a panel is in its place, and has the focus. */
async function arrived(page: Page, name: string) {
  await expect(title(page, name)).toBeVisible({ timeout: 10_000 })
  await settled(page)
  await expect(title(page, name)).toBeInViewport({ ratio: 1 })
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

test('has all panels leave together, each from its place in the stack', { tag: '@desktop' }, async ({ page }) => {
  await openPayment(page)
  await button(page, 'Pay €96.00').click()
  await arrived(page, 'Order confirmed')

  const panels = await page.evaluateHandle(() => Array.from(document.querySelectorAll<HTMLElement>('.panel__content')))
  await page.keyboard.press('Escape')
  await expect(panel(page)).toHaveCount(0)
  expect(await panels.evaluate(panels => panels.map(({ style }) => style.getPropertyValue('--above')))).toEqual(['2', '1', '0'])
})

test('orders what is in the bag, for whom it says', async ({ page }) => {
  await openPayment(page)
  await page.getByLabel('Name', { exact: true }).fill('Ada Lind')
  await page.getByLabel('Street').fill(' ')
  await button(page, 'Pay €96.00').click()
  await expect(page.getByLabel('Street')).toBeFocused()
  await page.getByLabel('Street').fill('1 Canal Street')
  await button(page, 'Pay €96.00').click()

  await arrived(page, 'Order confirmed')
  for (const text of ['Thank you, Ada', 'at 1 Canal Street.', /The Great Wave\s*€58\.00/, /William the hippo\s*€32\.00/, /Total\s*€96\.00/])
    await expect(panel(page, 'Order confirmed')).toContainText(text)
  await page.keyboard.press('Escape')
  await expect(panel(page)).toHaveCount(0)
})

test('stays open while it pays, whatever somebody tries', async ({ page, isMobile }) => {
  await openPayment(page)
  /** The two seconds of a payment last until the test says so. */
  const payments = await page.evaluateHandle(() => {
    const { setTimeout } = window
    const payments: (() => void)[] = []
    window.setTimeout = ((run: () => void, ms: number) => ms === 2000 ? payments.push(run) : setTimeout(run, ms)) as typeof setTimeout
    return payments
  })
  await button(page, 'Pay €96.00').click()

  await expect(button(page, 'Paying')).toBeFocused()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Escape')
  await panel(page, 'Payment').getByRole('button', { name: 'Close' }).click()
  await page.mouse.click(5, 300)
  if (isMobile)
    await swipeRight(page, 'Payment')
  await expectAccessible(page, '[role=dialog]')
  await expect(button(page, 'Paying')).toBeInViewport({ ratio: 0.99 })

  expect(await payments.evaluate(payments => payments.map(pay => pay()).length)).toBe(1)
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
  /** Where the button that pays will be. */
  const place = [x + width / 2, y + 5] as const
  await page.mouse.click(...place)
  await arrived(page, 'Payment')

  /** The example does nothing for this: the library keeps the second click from what the first one has opened. */
  await page.mouse.down({ clickCount: 2 })
  await page.mouse.up({ clickCount: 2 })
  await expect(button(page, 'Pay €96.00')).toBeVisible({ timeout: 1000 })
  await page.mouse.click(...place)
  await expect(button(page, 'Paying')).toBeVisible()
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
