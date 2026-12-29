import type { Page } from '@playwright/test'
import { expect, test } from '../support'

type Point = readonly [x: number, y: number]

/** The content covers 400 to 600 by 250 to 450, with its controls at the top. */
const INSIDE: Point = [500, 440]
const OUTSIDE: Point = [20, 680]
const CLOSED_BY_USER = ['a:beforeClose', 'a:update:false', 'a:closed']

async function drag(page: Page, from: Point, to: Point) {
  await page.mouse.move(...from)
  await page.mouse.down()
  await page.mouse.move(...to)
  await page.mouse.up()
}

async function pageButton(page: Page) {
  const button = page.locator('#page-button')
  const { x, y, width, height } = (await button.boundingBox())!
  return {
    point: [x + width / 2, y + height / 2] as Point,
    clicks: () => button.getAttribute('data-clicks'),
  }
}

test.describe('a click outside the content', () => {
  test('a click outside closes the modal on release, before the page gets the click', async ({ app, page }) => {
    await app.goto({ a: { contentTransition: 'vfm-fade' } })
    await app.open('a')
    await app.clearLog()
    await page.evaluate(() => {
      for (const type of ['mousedown', 'mouseup', 'click'])
        document.addEventListener(type, event => fixture.log.push(`${type} on ${(event.target as Element).id}`), true)
    })
    await page.mouse.click(...OUTSIDE)
    await app.expectLog(['mousedown on a', 'mouseup on a', 'a:beforeClose', 'a:update:false', 'click on a', 'a:closed'])
  })

  test('a click outside closes only the top modal, and never reaches the page', async ({ app, page }) => {
    await app.goto()
    const { point, clicks } = await pageButton(page)
    await app.openByClick('a', 'b')
    await page.mouse.click(...point)
    await expect(app.root('b')).toHaveCount(0)
    await app.expectEvent('a', 'opened')
    await page.mouse.click(...point)
    await expect(app.root('a')).toHaveCount(0)
    expect(await clicks()).toBe('0')
    await page.mouse.click(...point)
    await expect.poll(clicks).toBe('1')
  })

  test('a click outside closes only the inner one of two modals rendered in each other', async ({ app, page }) => {
    await app.goto({ inside: 'b-in-a', b: { appendTo: false } })
    await app.openByClick('a', 'b')
    await page.mouse.click(...OUTSIDE)
    await expect(app.root('b')).toHaveCount(0)
    await app.expectEvent('a', 'opened')
  })

  test('the second click of a double click on what opened the modal does not close it', async ({ app, page }) => {
    await app.goto()
    const { x, y, width, height } = (await page.locator('#open-a').boundingBox())!
    await page.mouse.click(x + width / 2, y + height / 2)
    await app.expectEvent('a', 'opened')
    await page.mouse.down({ clickCount: 2 })
    await page.mouse.up({ clickCount: 2 })
    await app.expectEvent('a', 'opened')
    await page.mouse.click(x + width / 2, y + height / 2)
    await app.expectEvent('a', 'closed')
  })

  test('a press or a release outside alone does nothing, and the focus stays inside', async ({ app, page }) => {
    await app.goto()
    await app.openByClick('a')
    await app.clearLog()
    await page.focus('#a-input')
    await drag(page, OUTSIDE, INSIDE)
    expect(await app.focused()).toBe('a-input')
    await drag(page, INSIDE, OUTSIDE)
    expect(await app.log()).toEqual([])
    await page.keyboard.press('Escape')
    await app.expectLog(CLOSED_BY_USER)
  })

  test('a press on content that stops the event still counts as inside', async ({ app, page }) => {
    await app.goto({ content: { a: 'stops-mousedown' } })
    await app.openByClick('a')
    await app.clearLog()
    await drag(page, OUTSIDE, INSIDE)
    await drag(page, INSIDE, OUTSIDE)
    expect(await app.log()).toEqual([])
    await page.mouse.click(...OUTSIDE)
    await app.expectLog(CLOSED_BY_USER)
  })

  test('only the primary button closes the modal', async ({ app, page }) => {
    await app.goto()
    await app.openByClick('a')
    await app.clearLog()
    await page.mouse.click(...OUTSIDE, { button: 'right' })
    await page.mouse.click(...OUTSIDE, { button: 'middle' })
    expect(await app.log()).toEqual([])
    await page.mouse.click(...OUTSIDE)
    await app.expectLog(CLOSED_BY_USER)
  })

  test('clickToClose: false reports the click instead, and moves the focus to the content', async ({ app, page }) => {
    await app.goto({ a: { clickToClose: false } })
    await app.openByClick('a')
    await app.clearLog()
    await page.focus('#a-input')
    await page.mouse.click(...OUTSIDE)
    await app.expectLog(['a:clickOutside'])
    await app.expectFocus('content of a')
    await drag(page, INSIDE, OUTSIDE)
    await page.mouse.click(...OUTSIDE)
    await app.expectLog(['a:clickOutside', 'a:clickOutside'])
  })
})

test.describe('a tap outside the content', () => {
  test.use({ hasTouch: true })

  test('a tap outside closes the modal without reaching the page, which gets the next tap while the modal leaves', async ({ app, page }) => {
    await app.goto({ a: { contentTransition: 'slowest' } })
    const { point, clicks } = await pageButton(page)
    await app.open('a')
    await app.clearLog()
    await page.touchscreen.tap(...point)
    await app.expectLog(['a:beforeClose', 'a:update:false'])
    expect(await clicks()).toBe('0')
    await page.touchscreen.tap(...point)
    await expect.poll(clicks).toBe('1')
    expect(await app.log()).toEqual(['a:beforeClose', 'a:update:false'])
  })
})

test.describe('an interactive background', () => {
  test('an interactive background gets the click outside, which leaves the modal open', async ({ app, page }) => {
    await app.goto({ a: { background: 'interactive' } })
    const { point, clicks } = await pageButton(page)
    await app.openByClick('a')
    await app.clearLog()
    await page.mouse.click(...point)
    await expect.poll(clicks).toBe('1')
    expect(await app.log()).toEqual([])
    await expect(app.content('a')).toBeVisible()
  })

  test('an interactive background can be typed in only when the modal does not trap the focus', async ({ app, page }) => {
    for (const [focusTrap, value] of [[undefined, ''], [false, 'x']] as const) {
      await app.goto({ a: { background: 'interactive', focusTrap } })
      await app.open('a')
      await page.click('#page-input')
      await page.keyboard.type('x')
      await expect(page.locator('#page-input')).toHaveValue(value)
    }
  })

  test('a click outside a modal with an interactive background closes the one below', async ({ app, page }) => {
    await app.goto({ b: { background: 'interactive' } })
    await app.openByClick('a', 'b')
    await page.mouse.click(...OUTSIDE)
    await app.expectEvent('a', 'closed')
    await app.expectEvent('b', 'opened')
  })
})

test.describe('a leaving modal', () => {
  for (const background of ['non-interactive', 'interactive'] as const) {
    test(`a leaving modal with background: '${background}' lets clicks through to the one below`, async ({ app, page }) => {
      await app.goto({ b: { background, contentTransition: 'slowest' } })
      await app.openByClick('a', 'b')
      await app.clearLog()
      await page.evaluate(() => void fixture.close('b'))
      /** Its place is under the content of `b`. */
      await page.click('#a-close')
      await app.expectLog(['b:beforeClose', 'b:update:false', 'a:beforeClose', 'a:update:false', 'a:closed', 'b:closed'])
    })
  }

  test('a modal opened again while it leaves takes clicks again', async ({ app, page }) => {
    await app.goto({ b: { contentTransition: 'slowest' } })
    await app.openByClick('a', 'b')
    await page.evaluate(() => void fixture.close('b'))
    await expect(app.root('b')).toHaveCSS('pointer-events', 'none')
    await page.evaluate(() => void fixture.open('b'))
    await page.click('#b-close')
    await app.expectEvent('b', 'closed')
    await app.expectEvent('a', 'opened')
  })
})
