import { expect, test } from '../support'

const FADE = { contentTransition: 'vfm-fade', overlayTransition: 'vfm-fade' }

test.describe('events and results', () => {
  test('by value: the events in order, with the content in the state each one stands for', async ({ app, page }) => {
    await app.goto({ a: FADE })
    await app.open('a')
    await app.expectLocked()
    await app.close('a')
    expect(await app.log()).toEqual(['a:beforeOpen', 'a:opened', 'a:beforeClose', 'a:closed'])

    const samples = await page.evaluate(() => fixture.samples)
    const [beforeOpen, opened, beforeClose, closed] = samples
    expect(beforeOpen).toMatchObject({ rootConnected: false, bodyOverflow: 'visible' })
    expect(opened).toMatchObject({ contentShown: true, transitioning: false, bodyOverflow: 'hidden', zIndex: '1000' })
    expect(beforeClose).toMatchObject({ contentShown: true, bodyOverflow: 'hidden' })
    expect(closed).toMatchObject({ rootConnected: true, contentShown: false, bodyOverflow: 'visible' })
    expect(opened.at - beforeOpen.at).toBeGreaterThan(250)
    expect(closed.at - beforeClose.at).toBeGreaterThan(250)
    await expect(app.root('a')).toHaveCount(0)
  })

  test('by id: tells the owner, and says what is already so', async ({ app, page }) => {
    await app.goto()
    expect(await page.evaluate(async () => [
      await fixture.open('a'),
      await fixture.open('a'),
      await fixture.close('a'),
      await fixture.close('a'),
      await fixture.toggle('a'),
      await fixture.toggle('a'),
      await fixture.open('nope'),
    ])).toEqual(['opened', 'already-opened', 'closed', 'already-closed', 'opened', 'closed', undefined])
    const once = ['a:beforeOpen', 'a:update:true', 'a:opened', 'a:beforeClose', 'a:update:false', 'a:closed']
    expect(await app.log()).toEqual([...once, ...once])
  })

  test('opened from code: statuses, and known to the manager while open', async ({ app, page }) => {
    await app.goto()
    expect(await page.evaluate(async () => [await fixture.handle('h').open(), fixture.opened()])).toEqual(['opened', ['h']])
    expect(await page.evaluate(async () => [await fixture.handle('h').close(), fixture.opened()])).toEqual(['closed', []])
    expect(await app.log()).toEqual(['h:beforeOpen', 'h:opened', 'h:beforeClose', 'h:closed'])
    await expect.poll(() => page.evaluate(() => fixture.statuses('h'))).toEqual(['opening', 'opened', 'closing', 'closed'])
  })

  test('two opens and two closes in one tick are one', async ({ app, page }) => {
    await app.goto({ a: { contentTransition: 'slow' }, h: { contentTransition: 'slow' } })
    const twice = (name: 'a' | 'h') => page.evaluate(async (name) => {
      const target = name === 'h' ? fixture.handle('h') : { open: () => fixture.open('a')!, close: () => fixture.close('a')! }
      return [
        ...await Promise.all([target.open(), target.open()]),
        ...await Promise.all([target.close(), target.close()]),
      ]
    }, name)
    expect(await twice('a')).toEqual(['opened', 'opened', 'closed', 'closed'])
    expect(await twice('h')).toEqual(['opened', 'opened', 'closed', 'closed'])
    expect((await app.log()).filter(entry => !entry.includes('update'))).toEqual([
      ...['beforeOpen', 'opened', 'beforeClose', 'closed'].map(event => `a:${event}`),
      ...['beforeOpen', 'opened', 'beforeClose', 'closed'].map(event => `h:${event}`),
    ])
  })

  test('by id: closed again while it opens, it never reports as opened', async ({ app, page }) => {
    await app.goto({ a: { contentTransition: 'slow' } })
    /** An owner that decides alone has not opened it yet. */
    expect(await page.evaluate(() => Promise.all([fixture.open('a'), fixture.close('a')]))).toEqual(['toggled-again', app.platform.controlled ? 'already-closed' : 'closed'])
    expect(await page.evaluate(async () => {
      const opening = fixture.open('a')
      await new Promise(resolve => setTimeout(resolve, 100))
      return Promise.all([opening, fixture.close('a')])
    })).toEqual(['toggled-again', 'closed'])
    expect(await app.log()).not.toContain('a:opened')
    await expect(app.root('a')).toHaveCount(0)
    await app.expectLocked(false)
  })

  test('opened from code: a close asked for while it opens waits', async ({ app, page }) => {
    await app.goto({ h: { contentTransition: 'slow' } })
    const results = page.evaluate(() => Promise.all([fixture.handle('h').open(), fixture.handle('h').close()]))
    await expect.poll(() => page.evaluate(() => fixture.handle('h').status())).toBe('opening')
    expect(await results).toEqual(['opened', 'closed'])
    expect(await app.log()).toEqual(['h:beforeOpen', 'h:opened', 'h:beforeClose', 'h:closed'])
  })

  test('stopped before events: nothing changes, and the owner gets its state back', async ({ app, page }) => {
    await app.goto()
    await page.evaluate(() => {
      fixture.stopNext('a', 'open')
      fixture.setShow('a', true)
    })
    await app.expectLog(['a:beforeOpen', 'a:update:false'])
    await expect(app.root('a')).toHaveCount(0)
    expect(await page.evaluate(() => fixture.getShow('a'))).toBe(false)

    await app.open('a')
    await app.clearLog()
    await page.evaluate(() => {
      fixture.stopNext('a', 'close')
      fixture.setShow('a', false)
    })
    await app.expectLog(['a:beforeClose', 'a:update:true'])
    await expect(app.content('a')).toBeVisible()
    expect(await page.evaluate(() => fixture.getShow('a'))).toBe(true)

    expect(await page.evaluate(() => {
      fixture.stopNext('a', 'close')
      return fixture.close('a')
    })).toBe('stopped')
    await expect(app.content('a')).toBeVisible()
  })

  test('destroyed: at once and without events, and it can open again', async ({ app, page }) => {
    await app.goto({ h: { contentTransition: 'slow' } })
    expect(await page.evaluate(() => {
      const opening = fixture.handle('h').open()
      setTimeout(fixture.handle('h').destroy, 100)
      return opening
    })).toBe('destroyed')
    await expect(app.root('h')).toHaveCount(0)
    await app.expectLocked(false)
    expect(await page.evaluate(() => fixture.handle('h').open())).toBe('opened')
    expect(await page.evaluate(() => {
      const closing = fixture.handle('h').close()
      setTimeout(fixture.handle('h').destroy, 100)
      return closing
    })).toBe('destroyed')
    await expect(app.root('h')).toHaveCount(0)
    await app.expectLocked(false)
    expect(await app.log()).toEqual(['h:beforeOpen', 'h:beforeOpen', 'h:opened', 'h:beforeClose'])
  })
})
