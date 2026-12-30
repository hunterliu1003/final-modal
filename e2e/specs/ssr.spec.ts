import type { Config } from '../shared/fixture'
import { expect, test } from '../support'

const urlOf = (config: Config) => `/ssr?config=${encodeURIComponent(JSON.stringify(config))}`

test.describe('rendered by a server', () => {
  test('an open modal is in the HTML, and hydration takes it over without a transition', async ({ app, page }) => {
    test.skip(!app.platform.sendsOpen, 'An open modal waits for the browser.')
    const config = { open: ['a' as const], a: { contentTransition: 'slow', overlayTransition: 'slow' } }
    await page.addInitScript(() => {
      const seen = Object.assign(window, { classes: [] as string[] })
      new MutationObserver(() => {
        const root = document.getElementById('a')
        if (root && !(root as any).fromServer && !('fixture' in window))
          (root as any).fromServer = true
        const names = root?.querySelector('.vfm__content')?.className
        if (names && seen.classes.at(-1) !== names)
          seen.classes.push(names)
      }).observe(document, { subtree: true, childList: true, attributes: true })
    })
    const html = await (await page.request.get(urlOf(config))).text()
    expect(html).toMatch(/id="a"/)
    /** On an element that the page has written, the stylesheet sets it. */
    if (!app.platform.inPlace)
      expect(html).toMatch(/z-index:\s*1000/)
    expect(html).toMatch(/id="a-close"/)

    await app.goto(config, '/ssr')
    await app.expectLog(['a:beforeOpen', 'a:opened'])
    await app.expectLocked()
    await app.expectFocus('content of a')
    await expect(app.root('a')).toHaveCount(1)
    expect(await page.evaluate(() => (document.getElementById('a') as any).fromServer)).toBe(true)
    expect(await page.evaluate(() => (window as any).classes.join(' '))).not.toContain('slow-')

    await page.keyboard.press('Escape')
    await expect(app.content('a')).toHaveClass(/slow-leave-active/)
    await app.expectEvent('a', 'closed')
    await expect(app.root('a')).toHaveCount(0)
    await app.expectLocked(false)
  })

  test('somebody who is in an open modal before the script keeps the focus and the scroll position', async ({ app, page }) => {
    test.skip(!app.platform.sendsOpen, 'An open modal waits for the browser.')
    let arrive = () => {}
    const script = new Promise<void>(resolve => arrive = resolve)
    await page.route('**/client.js', route => script.then(() => route.continue()))
    await page.goto(urlOf({ open: ['a'], content: { a: 'list' } }), { waitUntil: 'commit' })
    await page.focus('#a-input')
    const list = page.locator('#a-list')
    await list.evaluate(element => element.scrollTo(0, 100))
    arrive()
    await page.waitForFunction(() => 'fixture' in window)
    await app.expectEvent('a', 'opened')
    await app.expectFocus('a-input')
    expect(await list.evaluate(element => element.scrollTop)).toBe(100)
  })

  test('a closed modal opens after hydration', async ({ app, page }) => {
    await app.goto({}, '/ssr')
    await page.click('#open-a')
    await app.expectEvent('a', 'opened')
    await expect(app.root('a')).toBeVisible()
    expect(await app.root('a').evaluate(root => root.parentElement!.localName)).toBe(app.platform.inPlace ? 'main' : 'body')
  })

  test('a modal that was open is in the body the next time it opens', async ({ app, page }) => {
    await app.goto({ open: ['a'] }, '/ssr')
    await app.expectEvent('a', 'opened')
    await page.click('#a-close')
    await expect(app.root('a')).toHaveCount(0)
    await page.click('#open-a')
    await expect(app.inPlace('a')).toBeVisible()
    await app.expectFocus('content of a')
  })

  test('two open modals, one declared in the other, are taken over in their order', async ({ app, page }) => {
    await app.goto({ open: ['a', 'b'], inside: 'b-in-a' }, '/ssr')
    await app.expectEvent('a', 'opened')
    await app.expectEvent('b', 'opened')
    await expect(app.root('a')).toHaveCSS('z-index', '1000')
    await expect(app.root('b')).toHaveCSS('z-index', '1002')
    await app.expectFocus('content of b')
    await page.keyboard.press('Escape')
    await app.expectEvent('b', 'closed')
    await app.expectEvent('a', 'opened')
    await app.expectFocus('content of a')
    await page.keyboard.press('Escape')
    await app.expectEvent('a', 'closed')
    await app.expectLocked(false)
  })

  test('an open modal covers the window, also inside an element that contains what is fixed', async ({ app, page }) => {
    await app.goto({ open: ['a'], css: ['transformed'] }, '/ssr')
    await app.expectEvent('a', 'opened')
    await expect.poll(() => app.root('a').boundingBox()).toEqual({ x: 0, y: 0, width: 1000, height: 700 })
    await page.click('#a-close')
    await app.expectEvent('a', 'closed')
  })

  test('a closed modal that is kept mounted is hidden until it opens', async ({ app }) => {
    await app.goto({ a: { keepMounted: true } }, '/ssr')
    await expect(app.root('a')).toHaveCount(1)
    await expect(app.root('a')).toBeHidden()
    await app.open('a')
    await expect(app.content('a')).toBeVisible()
  })

  test('a dialog that is open from the start opens with hydration, over the page', async ({ app, page }) => {
    await app.goto({ open: ['d'] }, '/ssr')
    await app.expectEvent('d', 'opened')
    await expect(page.locator('#d:modal')).toBeVisible()
    await page.keyboard.press('Escape')
    await app.expectEvent('d', 'closed')
    await expect(app.root('d')).toBeHidden()
  })

  test('a modal that a module opens is in no response, and shows after hydration', async ({ app, page }) => {
    for (const config of [{ outside: true }, { outside: true }, {}])
      expect(await (await page.request.get(urlOf(config))).text()).not.toContain('o-close')
    await app.goto({ outside: true }, '/ssr')
    await expect(app.root('o')).toBeVisible()
    await page.click('#o-close')
    await expect(app.root('o')).toHaveCount(0)
  })
})

test.describe('rendered by a server, before any script runs', () => {
  test.use({ javaScriptEnabled: false })

  test('an open modal can be seen, but no closed one and no dialog', async ({ app, page }) => {
    test.skip(!app.platform.sendsOpen, 'An open modal waits for the browser.')
    await page.goto(urlOf({ open: ['a', 'd'], b: { keepMounted: true } }))
    await expect(app.content('a')).toBeVisible()
    await expect(app.root('b')).toHaveCount(app.platform.sendsClosed ? 1 : 0)
    for (const part of [app.root('b'), app.overlay('b'), app.content('b'), app.root('d')])
      await expect(part).toBeHidden()
    await expect(app.root('c')).toHaveCount(0)
    await expect(page.locator('#d:not([open])')).toHaveCount(1)
  })
})
