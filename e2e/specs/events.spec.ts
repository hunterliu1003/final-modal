import type { Page } from '@playwright/test'
import type { App } from '../support'
import { expect, test } from '../support'

const FADE = { contentTransition: 'vfm-fade', overlayTransition: 'vfm-fade' }

/** What closing them all gave for each modal, from the bottom up. */
function closeAll(page: Page) {
  return page.evaluate(async () => (await fixture.closeAll()).map(result => result.status === 'fulfilled' && result.value))
}

/** A component that opens `h` sees each of its statuses, on some platforms only with a transition. */
function statusesLast({ platform }: App) {
  return platform.rendersOnce ? { h: FADE } : {}
}

test.describe('events and results', () => {
  test('by value: the events in order, with the content in the state each one stands for', async ({ app, page }) => {
    await app.goto({ a: FADE })
    await app.open('a')
    await app.expectLocked()
    await app.close('a')
    expect(await app.log()).toEqual(['a:beforeOpen', 'a:opened', 'a:beforeClose', 'a:closed'])

    const samples = await page.evaluate(() => fixture.samples)
    const [beforeOpen, opened, beforeClose, closed] = samples
    expect(beforeOpen).toMatchObject({ ...(app.platform.inPlace ? { contentShown: false } : { rootConnected: false }), bodyOverflow: 'visible' })
    expect(opened).toMatchObject({ contentShown: true, transitioning: false, bodyOverflow: 'hidden', zIndex: '1000' })
    expect(beforeClose).toMatchObject({ contentShown: true, bodyOverflow: 'hidden' })
    expect(closed).toMatchObject({ rootConnected: true, contentShown: false, bodyOverflow: 'visible' })
    expect(opened.at - beforeOpen.at).toBeGreaterThan(250)
    expect(closed.at - beforeClose.at).toBeGreaterThan(250)
    await expect(app.root('a')).toHaveCount(0)
  })

  test('by value: there and back in one tick is no change', async ({ app, page }) => {
    await app.goto()
    await page.evaluate(() => {
      fixture.setShow('a', true)
      fixture.setShow('a', false)
    })
    await app.open('a')
    await page.evaluate(() => {
      fixture.setShow('a', false)
      fixture.setShow('a', true)
    })
    await app.close('a')
    expect(await app.log()).toEqual(['a:beforeOpen', 'a:opened', 'a:beforeClose', 'a:closed'])
  })

  test('by value: a close that its owner ignores happens, unless the owner decides alone', async ({ app, page }) => {
    await app.goto({ open: ['a'], oneWay: ['a'] })
    await app.expectFocus('content of a')
    await app.expectLog(['a:beforeOpen', 'a:opened'])
    await app.clearLog()
    await page.keyboard.press('Escape')

    if (app.platform.controlled) {
      await app.expectLog(['a:beforeClose', 'a:update:false'])
      await page.keyboard.press('Escape')
      await app.expectLog(['a:beforeClose', 'a:update:false', 'a:beforeClose', 'a:update:false'])
      await expect(app.content('a')).toBeVisible()
      await app.clearLog()
      await app.close('a')
      expect(await app.log()).toEqual(['a:closed'])
      return
    }
    await app.expectLog(['a:beforeClose', 'a:update:false', 'a:closed'])
    await app.clearLog()
    /** It still holds `true`, so only a change to that opens it again. */
    await page.evaluate(() => fixture.setShow('a', true))
    await page.evaluate(() => {
      fixture.setShow('a', false)
      return new Promise(resolve => setTimeout(resolve))
    })
    await app.open('a')
    expect(await app.log()).toEqual(['a:beforeOpen', 'a:opened'])
  })

  test('by value: opened again by the event right after the one that closed it', async ({ app, page }) => {
    await app.goto()
    await app.open('a')
    await app.expectFocus('content of a')
    await page.evaluate(async () => {
      document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
      /** What a browser gets done between two events: promises, but no timer and no frame. */
      for (let i = 0; i < 20; i++)
        await null
      fixture.setShow('a', true)
    })
    await app.expectEvent('a', 'opened')
    await app.expectFocus('content of a')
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

  test('by id: opened by the component that declares it, as soon as that has mounted', async ({ app }) => {
    for (const path of ['/', '/ssr'] as const) {
      await app.goto({ openFirst: 'a' }, path)
      await app.expectEvent('a', 'opened')
      await expect(app.content('a')).toBeVisible()
      expect((await app.log()).filter(event => event === 'a:beforeOpen')).toHaveLength(1)
    }
  })

  test('opened from code: statuses, and known to the manager while open', async ({ app, page }) => {
    await app.goto(statusesLast(app))
    expect(await page.evaluate(async () => [await fixture.handle('h').open(), fixture.opened()])).toEqual(['opened', ['h']])
    expect(await page.evaluate(async () => [await fixture.handle('h').close(), fixture.opened()])).toEqual(['closed', []])
    expect(await app.log()).toEqual(['h:beforeOpen', 'h:opened', 'h:beforeClose', 'h:closed'])
    await expect.poll(() => page.evaluate(() => fixture.statuses('h'))).toEqual(['opening', 'opened', 'closing', 'closed'])
  })

  test('the manager tells how far each open modal is, and closes each of them', async ({ app, page }) => {
    await app.goto({ a: { contentTransition: 'slow' }, h: { contentTransition: 'slow' } })
    const seen = await page.evaluate(async () => {
      const seen: string[] = []
      async function rendered() {
        for (let frame = 0; frame < 5; frame++)
          await new Promise(requestAnimationFrame)
      }
      function look() {
        const now = fixture.openModals().map(({ modalId, status }) => `${String(modalId)} ${status}`).join(', ')
        if (now !== seen.at(-1))
          seen.push(now)
        requestAnimationFrame(look)
      }
      look()
      await fixture.open('a')
      await rendered()
      await fixture.handle('h').open()
      await rendered()
      await fixture.openModals().at(-1)!.close()
      await rendered()
      return seen
    })
    expect(seen).toEqual([
      '',
      'a opening',
      'a opened',
      'a opened, h opening',
      'a opened, h opened',
      'a opened, h closing',
      'a opened',
    ])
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

  test('opened from code: closed and opened again in one tick, it leaves and comes back', async ({ app, page }) => {
    await app.goto({ h: { contentTransition: 'slow' } })
    expect(await page.evaluate(async () => {
      const { open, close } = fixture.handle('h')
      return [await open(), ...await Promise.all([close(), open()])]
    })).toEqual(['opened', 'toggled-again', 'opened'])
    await expect(app.content('h')).toBeVisible()
    await app.expectFocus('content of h')
    expect(await page.evaluate(() => fixture.handle('h').close())).toBe('closed')
    await app.expectLocked(false)
  })

  test('opened from code: opened again as soon as it has closed, it is asked once', async ({ app, page }) => {
    await app.goto()
    expect(await page.evaluate(async () => {
      const { open, close } = fixture.handle('h')
      return [await open(), await close(), await open()]
    })).toEqual(['opened', 'closed', 'opened'])
    await expect(app.content('h')).toBeVisible()
    expect(await app.log()).toEqual(['h:beforeOpen', 'h:opened', 'h:beforeClose', 'h:closed', 'h:beforeOpen', 'h:opened'])
  })

  test('opened from code: a close asked for while it opens waits', async ({ app, page }) => {
    await app.goto({ h: { contentTransition: 'slow' } })
    const results = page.evaluate(() => Promise.all([fixture.handle('h').open(), fixture.handle('h').close()]))
    await expect.poll(() => page.evaluate(() => fixture.handle('h').status())).toBe('opening')
    expect(await results).toEqual(['opened', 'closed'])
    expect(await app.log()).toEqual(['h:beforeOpen', 'h:opened', 'h:beforeClose', 'h:closed'])
  })

  test('opened from code: its component closes it by the open state that it binds', async ({ app, page }) => {
    test.skip(!app.platform.bindsOpen, 'Only who opens it holds that state.')
    await app.goto({ bindsOpen: true })
    for (const name of ['h', 'k'] as const) {
      for (let times = 0; times < 2; times++) {
        expect(await page.evaluate(name => fixture.handle(name).open(), name)).toBe('opened')
        await page.click(`#${name}-close`)
        await app.expectEvent(name, 'closed')
        await expect(app.root(name)).toBeHidden()
        expect(await page.evaluate(name => fixture.handle(name).status(), name)).toBe('closed')
      }
    }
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

    expect(await page.evaluate(() => {
      fixture.stopNext('a', 'open')
      return fixture.open('a')
    })).toBe('stopped')
    await expect(app.root('a')).toHaveCount(0)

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

  test('a stopped close keeps the modal open and the focus where it was, however it was asked for', async ({ app, page }) => {
    await app.goto()
    await app.openByClick('a')
    await page.click('#a-input')
    const stopped = ['a:beforeClose', ...(app.platform.repeatsOpen ? ['a:update:true'] : [])]
    async function stopNextClose() {
      await app.clearLog()
      await page.evaluate(() => fixture.stopNext('a', 'close'))
    }

    const ways = {
      'a click outside': () => page.mouse.click(20, 680),
      'Esc': () => page.keyboard.press('Escape'),
      'by id': () => page.evaluate(() => void fixture.close('a')),
      'close all': () => page.evaluate(() => void fixture.closeAll()),
    }
    for (const [way, ask] of Object.entries(ways)) {
      await test.step(way, async () => {
        await stopNextClose()
        await ask()
        await app.expectLog(stopped)
        await app.expectFocus('a-input')
        await expect(app.content('a')).toBeVisible()
      })
    }
    await stopNextClose()
    await page.click('#a-close')
    await app.expectLog(stopped)
    await page.click('#a-close')
    await app.expectEvent('a', 'closed')
  })

  test('opened from code: a stopped open or close says so, and changes no status', async ({ app, page }) => {
    await app.goto(statusesLast(app))
    expect(await page.evaluate(() => {
      fixture.stopNext('h', 'open')
      return Promise.all([fixture.handle('h').open(), fixture.handle('h').close()])
      /** Where `open()` renders it, it has been stopped when `close()` is called. */
    })).toEqual(['stopped', expect.stringMatching(/^(already-)?closed$/)])

    for (const name of ['h', 'k'] as const) {
      const ask = (change: 'open' | 'close', stop = false) => page.evaluate(([name, change, stop]) => {
        if (stop)
          fixture.stopNext(name, change)
        return fixture.handle(name)[change]()
      }, [name, change, stop] as const)

      expect(await ask('open', true)).toBe('stopped')
      await expect(app.root(name)).toBeHidden()
      expect(await ask('open')).toBe('opened')
      expect(await ask('close', true)).toBe('stopped')
      await expect(app.root(name)).toBeVisible()
      expect(await ask('close')).toBe('closed')
      /** `k` is still mounted this time. */
      expect(await ask('open', true)).toBe('stopped')
      await expect(app.root(name)).toBeHidden()
      await expect.poll(() => page.evaluate(name => fixture.statuses(name), name)).toEqual(['opening', 'opened', 'closing', 'closed'])
    }
  })

  test('opened from code: right after a stopped open or close, the next one is not lost', async ({ app, page }) => {
    await app.goto()
    for (const name of ['h', 'k'] as const) {
      for (const [change, result] of [['open', 'opened'], ['close', 'closed']] as const) {
        expect(await page.evaluate(async ([name, change]) => {
          fixture.stopNext(name, change)
          return [await fixture.handle(name)[change](), await fixture.handle(name)[change]()]
        }, [name, change] as const)).toEqual(['stopped', result])
      }
    }
  })

  test('a stop that comes after the listener has returned is too late', async ({ app, page }) => {
    await app.goto()
    const stopLate = (change: 'open' | 'close') => page.evaluate((change) => {
      fixture.stopNext('a', change, true)
      return fixture[change]('a')
    }, change)
    expect(await stopLate('open')).toBe('opened')
    expect(await stopLate('close')).toBe('closed')
  })

  test('unsaved changes: another modal asks, and the focus goes back to the form or to the page', async ({ app, page }) => {
    await app.goto()
    await app.openByClick('a')
    await page.click('#a-input')
    async function ask() {
      await page.evaluate(() => {
        fixture.stopNext('a', 'close')
        fixture.onEvent('a', 'beforeClose', { open: 'b', once: true })
      })
      await page.keyboard.press('Escape')
      await app.expectFocus('content of b')
    }

    await ask()
    await page.click('#b-close')
    await app.expectFocus('a-input')
    await ask()
    await page.evaluate(() => {
      fixture.setShow('b', false)
      fixture.setShow('a', false)
    })
    await app.expectFocus('open-a')
    await expect(page.locator(app.platform.inPlace ? '.vfm:visible' : '.vfm')).toHaveCount(0)
    await app.expectLocked(false)
  })

  test('closed again by its own beforeClose listener, it is asked once', async ({ app, page }) => {
    await app.goto()
    await app.open('a')
    await app.clearLog()
    expect(await page.evaluate(() => {
      fixture.onEvent('a', 'beforeClose', { close: 'a' })
      return fixture.close('a')
    })).toBe('closed')
    expect(await app.log()).toEqual(['a:beforeClose', 'a:update:false', 'a:closed'])
    expect(await page.evaluate(() => fixture.reactionResults)).toEqual(['closed'])
  })

  test('a listener can open and close other modals', async ({ app, page }) => {
    await app.goto()
    await page.evaluate(() => {
      fixture.onEvent('a', 'opened', { open: 'b' })
      fixture.onEvent('b', 'closed', { close: 'a' })
      fixture.setShow('a', true)
    })
    await app.expectFocus('content of b')
    await expect(app.root('a')).toHaveCSS('z-index', '1000')
    await expect(app.root('b')).toHaveCSS('z-index', '1002')
    await page.keyboard.press('Escape')
    await app.expectLog([
      ...['a:beforeOpen', 'a:opened', 'b:beforeOpen', 'b:opened'],
      ...['b:beforeClose', 'b:update:false', 'b:closed', 'a:beforeClose', 'a:update:false', 'a:closed'],
    ])
    await app.expectLocked(false)
  })

  test('close all: from the bottom up, and one that stops does not hold the others', async ({ app, page }) => {
    await app.goto()
    expect(await closeAll(page)).toEqual([])
    await page.evaluate(async () => {
      await fixture.open('a')
      await fixture.handle('h').open()
      await fixture.handle('k').open()
      await fixture.open('d')
      fixture.stopNext('h', 'close')
    })
    expect(await closeAll(page)).toEqual(['closed', 'stopped', 'closed', 'closed'])
    expect((await app.log()).filter(entry => entry.endsWith(':beforeClose'))).toEqual(['a', 'h', 'k', 'd'].map(name => `${name}:beforeClose`))
    await expect.poll(() => page.evaluate(() => fixture.opened())).toEqual(['h'])
    expect(await closeAll(page)).toEqual(['closed'])
  })

  test('close all: joins one that leaves and interrupts one that opens', async ({ app, page }) => {
    await app.goto({ a: { contentTransition: 'slow' }, b: { contentTransition: 'slow' } })
    await app.open('a')
    expect(await page.evaluate(async () => {
      const changes = Promise.all([fixture.close('a'), fixture.open('b')])
      await new Promise(resolve => setTimeout(resolve, 100))
      return [await fixture.closeAll(), await changes]
    })).toEqual([
      [{ status: 'fulfilled', value: 'closed' }, { status: 'fulfilled', value: 'closed' }],
      ['closed', 'toggled-again'],
    ])
  })

  test('close all: the focus goes back to what opened the first one', async ({ app, page }) => {
    await app.goto()
    await app.openByClick('a', 'b')
    await closeAll(page)
    await app.expectFocus('open-a')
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

  test('kept mounted, then opened with other props: it has them from its beforeOpen on', async ({ app, page }) => {
    test.skip(!app.platform.opensWithProps, 'It has them at once, or open() takes none.')
    await app.goto()
    await page.evaluate(async () => {
      const { open, close } = fixture.handle('k')
      await open()
      await close()
      await open('o')
    })
    expect(await app.log()).toEqual(['k:beforeOpen', 'k:opened', 'k:beforeClose', 'k:closed', 'o:beforeOpen', 'o:opened'])
  })

  test('kept mounted, then destroyed and opened in one go: beforeOpen is asked once', async ({ app, page }) => {
    await app.goto()
    expect(await page.evaluate(async () => {
      const { open, close, destroy } = fixture.handle('k')
      await open()
      await close()
      destroy()
      return open()
    })).toBe('opened')
    await expect(app.root('k')).toBeVisible()
    expect(await app.log()).toEqual(['k:beforeOpen', 'k:opened', 'k:beforeClose', 'k:closed', 'k:beforeOpen', 'k:opened'])
  })

  test('removed while it opens or closes: settles that as destroyed', async ({ app, page }) => {
    await app.goto({ a: { contentTransition: 'slow' } })
    const removeDuring = (change: 'open' | 'close') => page.evaluate((change) => {
      setTimeout(fixture.mount, 100, 'a', false)
      return fixture[change]('a')
    }, change)

    expect(await removeDuring('open')).toBe('destroyed')
    await expect(app.root('a')).toHaveCount(0)
    await app.expectLocked(false)
    await page.evaluate(() => {
      fixture.setShow('a', false)
      fixture.mount('a', true)
    })
    await app.open('a')
    expect(await removeDuring('close')).toBe('destroyed')
    await expect(app.root('a')).toHaveCount(0)
    await app.expectLocked(false)
    expect(await app.log()).toEqual(['a:beforeOpen', 'a:update:true', 'a:beforeOpen', 'a:opened', 'a:beforeClose', 'a:update:false'])
  })

  test('removed while open: without events, and the page and the modal below go on', async ({ app, page }) => {
    await app.goto()
    await app.openByClick('a', 'b')
    await expect(app.overlay('a')).toBeHidden()
    await page.evaluate(() => fixture.mount('b', false))
    await expect(app.root('b')).toHaveCount(0)
    await app.expectFocus('a-open-b')
    await expect(app.overlay('a')).toBeVisible()
    await app.expectLocked()

    await page.evaluate(() => fixture.mount('a', false))
    await expect(app.root('a')).toHaveCount(0)
    await app.expectFocus('open-a')
    await app.expectLocked(false)
    await expect.poll(() => page.evaluate(() => fixture.opened())).toEqual([])
    expect(await app.log()).toEqual(['a:beforeOpen', 'a:opened', 'b:beforeOpen', 'b:opened'])
  })

  test('removed while open, it opens again when it is back', async ({ app, page }) => {
    await app.goto()
    await app.open('a')
    await page.evaluate(() => fixture.mount('a', false))
    await expect(app.root('a')).toHaveCount(0)
    await page.evaluate(() => fixture.mount('a', true))
    await app.expectLog(['a:beforeOpen', 'a:opened', 'a:beforeOpen', 'a:opened'])
    await expect(app.content('a')).toBeVisible()
    await app.expectLocked()
  })

  test('open from the start: enters with its transition, and its content can close it', async ({ app, page }) => {
    await app.goto({ open: ['a'], a: { contentTransition: 'slow' } })
    await app.expectEvent('a', 'opened')
    await page.click('#a-close')
    await app.expectLog(['a:beforeOpen', 'a:opened', 'a:beforeClose', 'a:update:false', 'a:closed'])
    const [beforeOpen, opened] = await page.evaluate(() => fixture.samples)
    expect(opened.at - beforeOpen.at).toBeGreaterThan(350)
  })

  test('opened from code: one that starts open shows by itself', async ({ app }) => {
    test.skip(!!app.platform.inPlace, 'None starts open: a page calls open().')
    await app.goto({ h: { defaultOpen: true } })
    await app.expectLog(['h:beforeOpen', 'h:opened'])
    await expect(app.content('h')).toBeVisible()
    await app.expectLocked()
  })

  test('opened from code: one that starts open shows with its container, and open() joins it', async ({ app, page }) => {
    test.skip(!app.platform.needsContainer, 'There is no container to wait for.')
    app.allow(/no ModalsContainer/)
    await app.goto({ h: { defaultOpen: true }, k: { defaultOpen: true }, containers: 0 })
    expect(await page.evaluate(() => {
      const opening = fixture.handle('h').open()
      fixture.mountContainer(0, true)
      return opening
    })).toBe('opened')
    /** Nobody asked for this one. */
    await app.expectEvent('k', 'opened')
    await expect(app.root('h')).toBeVisible()
    expect((await app.log()).filter(entry => entry.startsWith('h:'))).toEqual(['h:beforeOpen', 'h:opened'])
  })

  test('opened from code: one that starts open never shows when it is closed before it could', async ({ app, page }) => {
    test.skip(!app.platform.needsContainer, 'There is no container to wait for.')
    app.allow(/no ModalsContainer/)
    await app.goto({ h: { defaultOpen: true }, containers: 0 })
    expect(await page.evaluate(() => {
      const closing = fixture.handle('h').close()
      fixture.mountContainer(0, true)
      return closing
    })).toBe('closed')
    await expect(app.root('h')).toHaveCount(0)
    expect(await app.log()).toEqual([])
  })
})
