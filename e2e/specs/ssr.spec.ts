import { expect, test } from '../support'

test.describe('rendered by a server', () => {
  test('an open modal is in the HTML, and hydration takes it over without a transition', async ({ app, page }) => {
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
    const html = await (await page.request.get(`/ssr?config=${encodeURIComponent(JSON.stringify(config))}`)).text()
    expect(html).toMatch(/id="a"/)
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

  test('a closed modal opens after hydration', async ({ app, page }) => {
    await app.goto({}, '/ssr')
    await page.click('#open-a')
    await app.expectEvent('a', 'opened')
    await expect(app.root('a')).toBeVisible()
    expect(await app.root('a').evaluate(root => root.parentElement!.localName)).toBe('body')
  })
})
