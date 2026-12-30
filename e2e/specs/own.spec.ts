import type { Page } from '@playwright/test'
import { expect, test } from '../support'

function logShown(page: Page) {
  return page.evaluate(() => {
    const { showModal } = HTMLDialogElement.prototype
    HTMLDialogElement.prototype.showModal = function () {
      fixture.log.push('shown')
      showModal.call(this)
    }
  })
}

test.describe('a dialog that the app makes itself', () => {
  test('has the events of a modal, and is not asked when it closes by itself', async ({ app, page }) => {
    await app.goto({ content: { l: 'form' } })
    await app.open('l')
    await page.keyboard.press('Escape')
    await app.expectLog(['l:beforeOpen', 'l:opened', 'l:beforeClose', 'l:update:false', 'l:closed'])
    await app.open('l')
    await app.clearLog()
    await page.click('#l-submit')
    await app.expectLog(['l:update:false', 'l:closed'])
  })

  test('stays open when the browser reports its last closing only after it was opened again', async ({ app, page }) => {
    await app.goto()
    await app.open('l')
    /** The `close` event comes in a task of its own, later than that. */
    await page.evaluate(async () => {
      const closed = new Promise(resolve => document.querySelector('#l')!.addEventListener('close', resolve, { once: true }))
      fixture.onEvent('l', 'closed', { open: 'l', once: true })
      fixture.setShow('l', false)
      await closed
    })
    await app.expectEvent('l', 'opened')
    await expect(page.locator('#l:modal')).toBeVisible()
  })

  test('goes with a part of the page that is hidden, and is open again once that is back', async ({ app, page }) => {
    test.skip(app.platform.hidesTrees !== true, 'A hidden part does not keep its state.')
    await app.goto({ hideable: true })
    await app.open('l')
    await app.clearLog()
    await page.evaluate(() => fixture.hide(true))
    await page.click('#page-button')
    await expect(page.locator('#page-button')).toHaveAttribute('data-clicks', '1')
    await page.evaluate(() => fixture.hide(false))
    await expect(page.locator('#l:modal')).toBeVisible()
    expect(await app.log()).toEqual([])
  })

  test('closed while its part of the page is hidden, it does not show once more', async ({ app, page }) => {
    test.skip(app.platform.hidesTrees !== true, 'A hidden part does not keep its state.')
    await app.goto({ hideable: true })
    await app.open('l')
    await page.evaluate(() => fixture.hide(true))
    await expect(app.root('l')).toBeHidden()
    await app.clearLog()
    await logShown(page)
    await page.evaluate(() => fixture.setShow('l', false))
    await page.evaluate(() => fixture.hide(false))
    await app.expectLog(['l:beforeClose', 'l:closed'])
  })

  test('in a part of the page that starts anew when it comes back, it is shown once', async ({ app, page }) => {
    test.skip(app.platform.hidesTrees !== 'anew', 'A hidden part keeps its state, or nothing hides one.')
    await app.goto({ hideable: true })
    await app.open('l')
    await page.evaluate(() => fixture.hide(true))
    await expect(app.root('l')).toBeHidden()
    await app.clearLog()
    await logShown(page)
    await page.evaluate(() => fixture.hide(false))
    await app.expectLog(['l:beforeOpen', 'shown', 'l:opened'])
    await expect(page.locator('#l:modal')).toBeVisible()
  })
})
