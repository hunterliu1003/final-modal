import type { Page } from '@playwright/test'
import type { Props } from '../shared/fixture'
import type { App } from '../support'
import { expect, test, touch } from '../support'

type Point = readonly [x: number, y: number]

/** The content is a box from 400, 250 to 600, 450. */
const MIDDLE: Point = [500, 350]
const LEFT_EDGE: Point = [410, 350]
const RIGHT_EDGE: Point = [590, 350]
const TOP_EDGE: Point = [500, 270]

/** Presses the mouse and moves it by so many pixels, without letting go. */
async function drag(page: Page, x: number, y: number, [fromX, fromY] = MIDDLE) {
  await page.mouse.move(fromX, fromY)
  await page.mouse.down()
  await page.mouse.move(fromX + x, fromY + y, { steps: 4 })
}

/** Swipes down in exactly this time: how long it takes this machine does not count for the page. */
async function swipeDownWithin(page: Page, milliseconds: number, y: number, from = MIDDLE) {
  const start = Date.parse('2030-01-01')
  await page.clock.setFixedTime(start)
  await drag(page, 0, y, from)
  await page.clock.setFixedTime(start + milliseconds)
  await page.mouse.up()
}

function expectOffset(app: App, x: number, y: number) {
  return expect(app.content('a')).toHaveCSS('transform', `matrix(1, 0, 0, 1, ${x}, ${y})`)
}

/** Ends a swipe that must not close it: the content springs back, and nobody was asked. */
async function expectSpringsBack(app: App) {
  await app.clearLog()
  await app.page.mouse.up()
  await expectOffset(app, 0, 0)
  await expect(app.content('a')).toContainClass('vfm-bounce-back')
  expect(await app.log()).toEqual([])
}

test.describe('swipe to close', () => {
  const open = async (app: App, props: Props) => {
    await app.goto({ content: { a: 'empty' }, a: props })
    await app.open('a')
  }

  test('the content follows the pointer that way, as far as its own size, and closes', async ({ app, page }) => {
    await app.goto({ content: { a: 'empty' } })
    for (const [swipeToClose, x, y] of [['up', 0, -1], ['down', 0, 1], ['left', -1, 0], ['right', 1, 0]] as const) {
      await app.setProps('a', { swipeToClose })
      await app.open('a')
      await expect(app.content('a')).toContainClass('vfm-bounce-back')
      await drag(page, x * 40, y * 40)
      await expectOffset(app, x * 40, y * 40)
      await expect(app.content('a')).not.toContainClass('vfm-bounce-back')
      await page.mouse.move(MIDDLE[0] + x * 250, MIDDLE[1] + y * 250)
      await expectOffset(app, x * 200, y * 200)
      await page.mouse.up()
      await app.expectEvent('a', 'closed')
    }
    expect((await app.log()).slice(-3)).toEqual(['a:beforeClose', 'a:update:false', 'a:closed'])
  })

  test('nothing moves without a direction to close in, nor in another one, nor with the right button', async ({ app, page }) => {
    await open(app, {})
    await drag(page, 0, 120)
    await expect(app.content('a')).toHaveCSS('transform', 'none')
    await page.mouse.up()

    await app.setProps('a', { swipeToClose: 'down' })
    for (const [x, y] of [[0, -120], [-120, 0], [120, 0], [120, 80]]) {
      await drag(page, x, y)
      await expectOffset(app, 0, 0)
      await expectSpringsBack(app)
    }

    await page.mouse.move(...MIDDLE)
    await page.mouse.down({ button: 'right' })
    await page.mouse.move(500, 470, { steps: 4 })
    await expectOffset(app, 0, 0)
    await page.mouse.up({ button: 'right' })
    await expectSpringsBack(app)
  })

  test('a slow swipe has to pass a tenth of the content, a quick one only a few pixels', async ({ app, page }) => {
    await open(app, { swipeToClose: 'down' })
    await swipeDownWithin(page, 400, 20)
    await expectSpringsBack(app)
    await swipeDownWithin(page, 200, 3)
    await expectSpringsBack(app)

    await swipeDownWithin(page, 400, 22)
    await app.expectEvent('a', 'closed')
    await app.open('a')
    await swipeDownWithin(page, 200, 10)
    await app.expectEvent('a', 'closed')
  })

  test('turned back before the release it springs back', async ({ app, page }) => {
    await open(app, { swipeToClose: 'down' })
    await drag(page, 0, 80)
    await page.mouse.move(500, 400, { steps: 4 })
    await expectOffset(app, 0, 50)
    await expectSpringsBack(app)
  })

  test('the content stays until the pointer has passed the threshold, and follows from there', async ({ app, page }) => {
    await open(app, { swipeToClose: 'down', threshold: 50 })
    await drag(page, 0, 30)
    await expectOffset(app, 0, 0)
    await page.mouse.move(500, 430)
    await expectOffset(app, 0, 30)
    await page.mouse.move(500, 380)
    await expectSpringsBack(app)

    await app.setProps('a', { threshold: 0 })
    await drag(page, 0, 30)
    await expectOffset(app, 0, 30)
  })

  test('a text field does not swipe, and a list only from its start', async ({ app, page }) => {
    await app.goto({ content: { a: 'list' }, a: { swipeToClose: 'down' } })
    await app.open('a')
    const input = (await page.locator('#a-input').boundingBox())!
    await drag(page, 0, 120, [input.x + 50, input.y + 12])
    await expectOffset(app, 0, 0)
    await expectSpringsBack(app)

    await drag(page, 0, 120, [580, 300])
    await page.mouse.up()
    await app.expectEvent('a', 'closed')

    await app.open('a')
    await page.locator('#a-list').evaluate(list => list.scrollTop = 50)
    await drag(page, 0, 120, [580, 300])
    await expectOffset(app, 0, 0)
    await expectSpringsBack(app)
  })

  test('selecting text in the modal does not swipe it', async ({ app, page }) => {
    await app.goto({ content: { a: 'text' }, a: { swipeToClose: 'down' } })
    await app.open('a')
    const text = (await page.locator('#a-text').boundingBox())!
    await drag(page, 60, 0, [text.x + 20, text.y + 10])
    await page.mouse.move(text.x + 80, text.y + 130, { steps: 4 })
    expect(await page.evaluate(() => String(getSelection()))).not.toBe('')
    await expectOffset(app, 0, 0)
    await expectSpringsBack(app)
  })

  test('released outside the content it closes too, leaves from there, and is back in its place the next time', async ({ app, page }) => {
    await open(app, { swipeToClose: 'down', contentTransition: { name: 'slow', duration: { enter: 0, leave: 1000 } } })
    await drag(page, 180, 200)
    await page.mouse.up()
    await expect(app.content('a')).toContainClass('slow-leave-active')
    await expectOffset(app, 0, 200)
    await app.expectEvent('a', 'closed')
    await app.open('a')
    await expectOffset(app, 0, 0)
  })

  test('a swipe that beforeClose stops springs back', async ({ app, page }) => {
    await open(app, { swipeToClose: 'down' })
    await page.evaluate(() => fixture.stopNext('a', 'close'))
    await drag(page, 0, 60)
    await expectOffset(app, 0, 60)
    await page.mouse.up()
    await expectOffset(app, 0, 0)
    expect(await app.log()).toContain('a:beforeClose')
    expect(await app.log()).not.toContain('a:update:false')
  })

  test('a swipe its owner does not follow springs back, where the owner decides alone', async ({ app, page }) => {
    await app.goto({ content: { a: 'empty' }, a: { swipeToClose: 'down' }, open: ['a'], oneWay: ['a'] })
    await app.expectEvent('a', 'opened')
    await drag(page, 0, 60)
    await page.mouse.up()
    if (app.platform.controlled) {
      await expectOffset(app, 0, 0)
      await app.expectEvent('a', 'update:false')
    }
    else {
      await app.expectEvent('a', 'closed')
    }
  })
})

test.describe('swipe to close with a finger', () => {
  test.use({ hasTouch: true })

  test('the content follows the finger and closes', async ({ app, page, browserName }) => {
    await app.goto({ content: { a: 'empty' }, a: { swipeToClose: 'down' } })
    await app.open('a')
    await touch(app.content('a'), ['touchstart', 500, 350], ['touchmove', 500, 380], ['touchmove', 500, 410])
    await expectOffset(app, 0, 60)
    await touch(app.content('a'), ['touchend', 500, 410])
    await app.expectEvent('a', 'closed')

    /** Only Chromium lets a test touch the screen, where the browser could take the gesture for a scroll. */
    if (browserName !== 'chromium')
      return
    await app.open('a')
    const devtools = await page.context().newCDPSession(page)
    const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...touchPoints: { x: number, y: number }[]) => devtools.send('Input.dispatchTouchEvent', { type, touchPoints })
    await send('touchStart', { x: 500, y: 350 })
    for (const y of [360, 370, 390, 410])
      await send('touchMove', { x: 500, y })
    await expectOffset(app, 0, 60)
    await send('touchEnd')
    await app.expectEvent('a', 'closed')
  })

  test('when the browser drags something in the modal instead, the content does not stay on the mouse', async ({ app, page }) => {
    await app.goto({ content: { a: 'text' }, a: { swipeToClose: 'down' } })
    await app.open('a')
    const text = page.locator('#a-text')
    await text.evaluate((text: HTMLElement) => {
      text.draggable = true
      text.addEventListener('dragstart', () => text.dataset.dragged = 'yes')
    })
    const { x, y } = (await text.boundingBox())!
    await swipeDownWithin(page, 400, 15, [x + 20, y + 12])
    await expect(text).toHaveAttribute('data-dragged', 'yes')
    await page.mouse.move(x + 20, y + 120)
    await expectOffset(app, 0, 0)
    await expect(app.content('a')).toContainClass('vfm-bounce-back')
  })
})

test.describe('swipe banner', () => {
  const bar = (page: Page, side: 'back' | 'forward') => page.locator(`#a .vfm-swipe-banner-${side}`)

  test('only the bars at the edges of the content swipe it, in every direction', async ({ app, page }) => {
    await app.goto({ content: { a: 'empty' }, a: { showSwipeBanner: true, swipeToClose: 'right' } })
    await app.open('a')
    expect(await bar(page, 'back').boundingBox()).toEqual({ x: 400, y: 250, width: 27, height: 200 })
    expect(await bar(page, 'forward').boundingBox()).toEqual({ x: 573, y: 250, width: 27, height: 200 })
    await drag(page, 120, 0)
    await expectOffset(app, 0, 0)
    await expectSpringsBack(app)

    await drag(page, 120, 0, LEFT_EDGE)
    await expectOffset(app, 120, 0)
    await page.mouse.up()
    await app.expectEvent('a', 'closed')

    await app.setProps('a', { swipeToClose: 'down' })
    await app.open('a')
    await drag(page, 0, 120, RIGHT_EDGE)
    await expectOffset(app, 0, 120)
    await page.mouse.up()
    await app.expectEvent('a', 'closed')
  })

  test('a banner of your own moves the content by the size of the content, not of the banner', async ({ app, page }) => {
    await app.goto({ content: { a: 'empty' }, a: { showSwipeBanner: true, swipeBanner: true, swipeToClose: 'down' } })
    await app.open('a')
    await expect(bar(page, 'back')).toHaveCount(0)
    await swipeDownWithin(page, 400, 15, TOP_EDGE)
    await expectSpringsBack(app)
    await drag(page, 0, 120, TOP_EDGE)
    await expectOffset(app, 0, 120)
    await page.mouse.up()
    await app.expectEvent('a', 'closed')
  })

  test('the bars keep the browser from navigating: both with preventNavigationGestures, else the one a swipe starts from', async ({ app, page }) => {
    await app.goto()
    await app.open('a')
    await expect(page.locator('.vfm-swipe-banner-container')).toHaveCount(0)

    await app.setProps('a', { preventNavigationGestures: true })
    expect(await bar(page, 'back').boundingBox()).toEqual({ x: 0, y: 0, width: 27, height: 700 })
    expect(await bar(page, 'forward').boundingBox()).toEqual({ x: 973, y: 0, width: 27, height: 700 })

    for (const [props, back, forward] of [
      [{ preventNavigationGestures: true }, true, true],
      [{ preventNavigationGestures: false, showSwipeBanner: true, swipeToClose: 'left' }, true, false],
      [{ swipeToClose: 'right' }, false, true],
      [{ swipeToClose: 'down' }, false, false],
    ] as [Props, boolean, boolean][]) {
      await app.setProps('a', props)
      expect(await touch(bar(page, 'back'), ['touchstart', ...LEFT_EDGE], ['touchend', ...LEFT_EDGE])).toEqual([back, false])
      expect(await touch(bar(page, 'forward'), ['touchstart', ...RIGHT_EDGE], ['touchend', ...RIGHT_EDGE])).toEqual([forward, false])
    }
  })
})
