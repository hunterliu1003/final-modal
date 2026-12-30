import type { Page } from '@playwright/test'
import type { Props } from '../shared/fixture'
import { expect, test, touch } from '../support'

/** Declared inside `#scroller`, and leaves the mouse to what is behind it. */
const IN_SCROLLER: Props = { appendTo: false, background: 'interactive' }

/** Turns the wheel under the mouse and gives the page two frames to scroll, then tells how far it and `#scroller` are. */
async function wheel(page: Page) {
  await page.evaluate(() => {
    const twoFrames = (done: () => void) => requestAnimationFrame(() => requestAnimationFrame(done))
    Object.assign(window, { turned: new Promise<void>(resolve => addEventListener('wheel', () => twoFrames(resolve), { once: true, passive: true })) })
  })
  await page.mouse.wheel(0, 100)
  return page.evaluate(async () => {
    await (window as any).turned
    return { page: scrollY, scroller: document.getElementById('scroller')!.scrollTop }
  })
}

function widthOf(page: Page, selector: string) {
  return page.locator(selector).evaluate(element => element.getBoundingClientRect().width)
}

test.describe('scroll lock', () => {
  test('the page behind stays where it is until the modal has closed', async ({ app, page }) => {
    await app.goto({ a: { contentTransition: { name: 'slow', duration: { enter: 0, leave: 1000 } } } })
    await page.evaluate(() => scrollTo(0, 500))
    await page.mouse.move(700, 100)
    await app.open('a')
    expect(await wheel(page)).toMatchObject({ page: 500 })

    await page.evaluate(() => fixture.setShow('a', false))
    expect(await wheel(page)).toMatchObject({ page: 500 })
    expect((await app.log()).at(-1)).toBe('a:beforeClose')

    await app.expectEvent('a', 'closed')
    expect((await wheel(page)).page).toBeGreaterThan(500)
  })

  test('the page gets back the overflow it had on each axis', async ({ app, page }) => {
    await app.goto()
    const overflow = () => page.evaluate(() => [document.body.style.overflowX, document.body.style.overflowY])
    await page.evaluate(() => void Object.assign(document.body.style, { overflowX: 'scroll', overflowY: 'auto' }))
    await app.open('a')
    expect(await overflow()).toEqual(['hidden', 'hidden'])
    await app.close('a')
    expect(await overflow()).toEqual(['scroll', 'auto'])
  })

  test('without the lock the page scrolls behind the modal, and turning it on or off applies at once', async ({ app, page }) => {
    await app.goto({ a: { lockScroll: false } })
    await page.mouse.move(700, 100)
    await app.open('a')
    const { page: position } = await wheel(page)
    expect(position).toBeGreaterThan(0)

    await app.setProps('a', { lockScroll: true })
    await app.expectLocked()
    await app.setProps('a', { lockScroll: false })
    await app.expectLocked(false)
    await app.setProps('a', { lockScroll: true })
    await app.expectLocked()
    await app.close('a')
    await app.expectLocked(false)
  })

  test('a scroll container around the modals is locked with the page, until the last of them has closed', async ({ app, page }) => {
    await app.goto({ css: ['classic-scrollbars'], place: 'scroller', a: IN_SCROLLER, b: IN_SCROLLER })
    const width = await widthOf(page, '#scroller > .filler')
    await page.mouse.move(150, 200)
    await app.open('a')
    await app.open('b')
    expect(await wheel(page)).toEqual({ page: 0, scroller: 0 })
    expect(await widthOf(page, '#scroller > .filler')).toBe(width)
    await app.close('a')
    expect(await wheel(page)).toEqual({ page: 0, scroller: 0 })
    await app.close('b')
    expect((await wheel(page)).scroller).toBeGreaterThan(0)
    expect(await page.locator('#scroller').evaluate(scroller => scroller.style.cssText)).toBe('')
  })

  test('the page keeps its width while its scrollbar is gone, however many modals are open', async ({ app, page }) => {
    await app.goto({ css: ['classic-scrollbars'] })
    await page.evaluate(() => document.body.style.paddingRight = '10px')
    const width = 1000 - 15 - 10
    expect(await widthOf(page, 'main')).toBe(width)
    for (const name of ['a', 'b', 'c'] as const) {
      await app.open(name)
      expect(await widthOf(page, 'main')).toBe(width)
    }
    for (const name of ['a', 'c', 'b'] as const) {
      await app.close(name)
      expect(await widthOf(page, 'main')).toBe(width)
    }
    expect(await page.evaluate(() => document.body.style.paddingRight)).toBe('10px')
  })

  test('no room is kept for the scrollbar with reserveScrollBarGap off, nor when there is none or the page keeps it itself', async ({ app, page }) => {
    await app.goto({ css: ['classic-scrollbars'], a: { reserveScrollBarGap: false } })
    await app.open('a')
    expect(await widthOf(page, 'main')).toBe(1000)

    await app.goto({ css: ['classic-scrollbars'] })
    await page.addStyleTag({ content: '.tall { height: auto }' })
    expect(await widthOf(page, 'main')).toBe(1000)
    await app.open('a')
    expect(await widthOf(page, 'main')).toBe(1000)

    await app.goto({ css: ['stable-gutter'] })
    await app.open('a')
    expect(await page.evaluate(() => getComputedStyle(document.body).paddingRight)).toBe('0px')
  })

  test('the page keeps its width also when the browser drops the stable gutter of a styled scrollbar', async ({ app, page }) => {
    await app.goto({ css: ['classic-scrollbars', 'stable-gutter'] })
    expect(await widthOf(page, 'main')).toBe(985)
    await app.open('a')
    expect(await widthOf(page, 'main')).toBe(985)
    await app.close('a')
    expect(await widthOf(page, 'main')).toBe(985)
    expect(await page.evaluate(() => document.body.style.cssText)).toBe('')
  })

  test('what the page writes on a locked element does not unlock it, and is there once the modal has closed', async ({ app, page }) => {
    await app.goto({ place: 'scroller', a: IN_SCROLLER })
    await app.open('a')
    const style = () => page.locator('#scroller').evaluate(({ style }) => [style.height, style.overflowY])
    await page.locator('#scroller').evaluate(({ style }) => Object.assign(style, { height: '200px', overflowY: 'scroll' }))
    await expect.poll(style).toEqual(['200px', 'hidden'])
    await app.close('a')
    expect(await style()).toEqual(['200px', 'scroll'])
  })

  test('an opening that is stopped, or closed again before it rendered, never locks the page', async ({ app, page }) => {
    await app.goto()
    await page.evaluate(async () => {
      fixture.stopNext('a', 'open')
      await fixture.open('a')
      await Promise.all([fixture.open('a'), fixture.close('a')])
    })
    await expect(app.root('a')).toHaveCount(0)
    /** A lock that has been released leaves an empty attribute behind. */
    expect(await page.evaluate(() => document.body.getAttribute('style'))).toBeNull()
  })

  test('a page that scrolls by the overflow of its html element is locked as well', async ({ app, page }) => {
    await app.goto({ css: ['html-overflow', 'classic-scrollbars'] })
    const width = await widthOf(page, 'main')
    await page.mouse.move(700, 100)
    await app.open('a')
    expect(await wheel(page)).toMatchObject({ page: 0 })
    expect(await widthOf(page, 'main')).toBe(width)
    await app.close('a')
    expect((await wheel(page)).page).toBeGreaterThan(0)
    expect(await page.evaluate(() => document.documentElement.style.cssText)).toBe('')
  })
})

test.describe('scroll lock on iOS, where hidden overflow does not stop a finger', () => {
  test.use({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' })

  test('a finger does not move the page while a modal is open', async ({ app, page }) => {
    await app.goto()
    const pull = () => touch(page.locator('#page-button'), ['touchstart', 20, 100], ['touchmove', 20, 60])
    expect(await pull()).toEqual([false, false])
    await app.open('a')
    expect(await pull()).toEqual([false, true])
    await app.close('a')
    expect(await pull()).toEqual([false, false])
  })

  test('a finger scrolls a list in the modal, and at its ends does not go on with the page', async ({ app, page }) => {
    await app.goto({ content: { a: 'list' } })
    await app.open('a')
    const list = page.locator('#a-list')
    const pullUp = () => touch(list, ['touchstart', 500, 300], ['touchmove', 500, 260])
    const pullDown = () => touch(list, ['touchstart', 500, 300], ['touchmove', 500, 340])
    expect(await pullDown()).toEqual([false, true])
    expect(await pullUp()).toEqual([false, false])
    await list.evaluate(list => list.scrollTop = list.scrollHeight)
    expect(await pullDown()).toEqual([false, false])
    expect(await pullUp()).toEqual([false, true])
  })
})
