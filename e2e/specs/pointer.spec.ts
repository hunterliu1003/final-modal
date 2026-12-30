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

async function centerOf(page: Page, selector: string): Promise<Point> {
  const { x, y, width, height } = (await page.locator(selector).boundingBox())!
  return [x + width / 2, y + height / 2]
}

async function pageButton(page: Page) {
  return {
    point: await centerOf(page, '#page-button'),
    clicks: () => page.locator('#page-button').getAttribute('data-clicks'),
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

  test('a modal can be clicked while a dialog of another library turns that off for the body', async ({ app, page }) => {
    await app.goto()
    await page.evaluate(() => document.body.style.pointerEvents = 'none')
    await app.open('a')
    await page.click('#a-close')
    await app.expectEvent('a', 'closed')
    await app.open('a')
    await page.mouse.click(...OUTSIDE)
    await app.expectEvent('a', 'closed')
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

  test('the scrollbar of a modal that scrolls its content does not close it', async ({ app, page }) => {
    await app.goto({ css: ['classic-scrollbars'], a: { style: { overflowY: 'auto' }, contentStyle: { height: '2000px' } } })
    await app.open('a')
    await app.clearLog()
    const scrolled = () => app.root('a').evaluate(root => root.scrollTop)
    await drag(page, [992, 100], [992, 200])
    await expect.poll(scrolled).toBeGreaterThan(0)
    /** The one of macOS lies over the content, and only shows by what it does. */
    await page.mouse.move(...OUTSIDE)
    await page.mouse.down()
    await app.root('a').evaluate(root => root.scrollTop = 0)
    await page.mouse.up()
    expect(await app.log()).toEqual([])
    await page.mouse.click(...OUTSIDE)
    await app.expectLog(CLOSED_BY_USER)
  })

  test('a click outside closes the modal of a page with zoom, also on the border of its root', async ({ app, page }) => {
    await app.goto({ css: ['zoomed'], a: { style: { border: '20px solid transparent' } } })
    for (const point of [[995, 350], [20, 695], [995, 695], [5, 5]] as Point[]) {
      await app.open('a')
      await page.mouse.click(...point)
      await expect.poll(() => app.log()).toContain('a:closed')
      await app.clearLog()
    }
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

test('a click in a modal reaches what is in there before it reaches the page', async ({ app, page }) => {
  await app.goto()
  await app.open('a')
  await app.clearLog()
  /** A router can listen there, which follows a link unless its own listener prevents that. */
  await page.evaluate(() => document.documentElement.addEventListener('click', () => fixture.log.push('click on the page')))
  await page.click('#a-close')
  await app.expectEvent('a', 'closed')
  const log = await app.log()
  expect(log[0]).toBe('a:beforeClose')
  expect(log).toContain('click on the page')
})

test.describe('the second click of a double one', () => {
  /** The browser counts the clicks, and Playwright only when told. Without a pause, the second one comes before Angular has rendered. */
  async function doubleClick(page: Page, selector: string) {
    await page.mouse.click(...await centerOf(page, selector))
    await clickAgain(page, 2)
  }

  async function clickAgain(page: Page, clickCount: number) {
    await page.waitForTimeout(50)
    await page.mouse.down({ clickCount })
    await page.mouse.up({ clickCount })
  }

  test('does not close the modal that the first one opened, and a click after that does', async ({ app, page }) => {
    await app.goto()
    await doubleClick(page, '#open-a')
    await clickAgain(page, 3)
    await app.expectEvent('a', 'opened')
    expect(await app.log()).not.toContain('a:beforeClose')
    await page.mouse.click(...await centerOf(page, '#open-a'))
    await app.expectEvent('a', 'closed')
  })

  test('is followed by one that counts, as in steps that are a modal each', async ({ app, page }) => {
    await app.goto()
    await app.openByClick('a')
    await doubleClick(page, '#a-open-b')
    await app.expectEvent('b', 'opened')
    expect(await app.log()).not.toContain('c:beforeOpen')
    await clickAgain(page, 3)
    await app.expectEvent('c', 'opened')
  })

  test('presses nothing in a modal that the first one opened, nor behind one that it closed', async ({ app, page }) => {
    await app.goto({ b: { contentTransition: 'slowest' } })
    await app.openByClick('a')
    /** The buttons of both modals are in the same places. */
    await doubleClick(page, '#a-open-b')
    await app.expectEvent('b', 'opened')
    await doubleClick(page, '#b-close')
    await app.expectEvent('b', 'closed')
    expect(await app.log()).not.toContain('c:beforeOpen')
    await app.expectEvent('a', 'opened')
    await app.expectFocus('a-open-b')
    await page.click('#a-close')
    await app.expectEvent('a', 'closed')
  })

  test('presses what is behind the modal when the first one was outside of it', async ({ app, page }) => {
    await app.goto({ a: { contentTransition: 'slowest' } })
    const { clicks } = await pageButton(page)
    await app.open('a')
    await doubleClick(page, '#page-button')
    await expect.poll(clicks).toBe('1')
  })

  test('counts in the modal that both were in', async ({ app, page }) => {
    await app.goto({ a: { clickToClose: false } })
    await app.openByClick('a')
    await app.clearLog()
    await doubleClick(page, '#open-a')
    await app.expectLog(['a:clickOutside', 'a:clickOutside'])
    await doubleClick(page, '#a-input')
    await app.expectFocus('a-input')
  })

  test.describe('with a finger', () => {
    test.use({ hasTouch: true })

    test('neither closes the modal that the first one opened, nor presses anything in it', async ({ app, page }) => {
      await app.goto()
      for (const [selector, name] of [['#open-a', 'a'], ['#a-open-b', 'b']] as const) {
        const point = await centerOf(page, selector)
        await page.touchscreen.tap(...point)
        await page.touchscreen.tap(...point)
        await app.expectEvent(name, 'opened')
        await app.expectFocus(`content of ${name}`)
      }
      expect(await app.log()).not.toContain('a:beforeClose')
      expect(await app.log()).not.toContain('c:beforeOpen')
    })
  })
})

test.describe('a tap that opens a modal before the finger has left', () => {
  test.use({ hasTouch: true })

  for (const [type, where] of [['pointerdown', 'beside'], ['pointerup', 'in'], ['touchend', 'in'], ['touchend', 'beside']] as const) {
    test(`on ${type} does not press what comes ${where} its content`, async ({ app, page }) => {
      await app.goto()
      const target = page.locator('#page-button')
      await target.evaluate((button, [type, left]) => {
        button.style.cssText = `position: fixed; z-index: 1; top: 250px; left: ${left}; width: 90px; height: 100px`
        button.addEventListener(type, () => void fixture.open('a'))
      }, [type, where === 'in' ? '400px' : '10px'])
      await page.touchscreen.tap(...await centerOf(page, '#page-button'))
      await app.expectEvent('a', 'opened')
      /** The next tap is no double one any more then. */
      await page.waitForTimeout(400)
      expect(await app.log()).not.toContain('a:beforeClose')
      await page.tap('#a-close')
      await app.expectEvent('a', 'closed')
    })
  }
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
      await app.goto({ b: { background, contentTransition: { name: 'slowest', duration: { leave: 60_000 } } } })
      await app.openByClick('a', 'b')
      await app.clearLog()
      await page.evaluate(() => void fixture.close('b'))
      /** Its place is under the content of `b`. */
      await page.click('#a-close')
      await app.expectLog(['b:beforeClose', 'b:update:false', 'a:beforeClose', 'a:update:false', 'a:closed'])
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
