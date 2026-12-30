import type { App } from '../support'
import { expect, test } from '../support'

/** On the backdrop, away from everything that is centered. */
const OUTSIDE = [20, 680] as const
const CLOSED_BY_USER = ['d:cancel', 'd:beforeClose', 'd:update:false', 'd:closed']
const MODAL_CLOSED_BY_USER = ['a:beforeClose', 'a:update:false', 'a:closed']

/** Everything but the native `close`, which has no fixed place among the others. */
async function expectLog(app: App, log: string[]) {
  await expect.poll(async () => (await app.log()).filter(entry => !/^[de]:close\(/.test(entry))).toEqual(log)
}

/** With real clicks: a browser closes dialogs together when nothing was clicked between their openings. */
async function openWithModalOver(app: App) {
  await app.page.click('#open-d')
  await app.expectEvent('d', 'opened')
  await app.page.click('#d-open-a')
  await app.expectEvent('a', 'opened')
  await app.expectFocus('content of a')
}

test.describe('a dialog', () => {
  test('opens in the top layer over a page that cannot be used, and Esc closes it', async ({ app, page }) => {
    await app.goto({ d: { attributes: { 'aria-label': 'Settings', 'data-x': '1' } } })
    await page.click('#page-input')
    await app.open('d')
    await expect(page.getByRole('dialog', { name: 'Settings' })).toHaveId('d')
    await expect(page.locator('#d:modal')).toBeVisible()
    expect(await app.root('d').evaluate(dialog => dialog.getAttributeNames().sort())).toEqual(['aria-label', 'data-x', 'id', 'open'])
    await app.expectFocus('d-input')
    const button = (await page.locator('#page-button').boundingBox())!
    await page.mouse.click(button.x + 5, button.y + 5)

    await app.clearLog()
    await page.keyboard.press('Escape')
    await expectLog(app, CLOSED_BY_USER)
    await app.expectFocus('page-input')
    await expect(page.locator('#page-button')).toHaveAttribute('data-clicks', '0')
    await expect(app.root('d')).toHaveCount(1)
    await expect(app.root('d')).toBeHidden()
  })

  test('stays open on Esc when beforeClose is stopped, and is not even asked when cancel is prevented', async ({ app, page }) => {
    await app.goto()
    await app.open('d')
    await app.clearLog()
    await page.evaluate(() => fixture.stopNext('d', 'close'))
    /** A browser lets a page refuse only once after each click. */
    await page.click('#d-input')
    await page.keyboard.press('Escape')
    const refused = ['d:cancel', 'd:beforeClose', ...(app.platform.repeatsOpen ? ['d:update:true'] : [])]
    await expectLog(app, refused)
    await expect(page.locator('#d:modal')).toBeVisible()

    await page.evaluate(() => fixture.onEvent('d', 'prevent-cancel'))
    await page.click('#d-input')
    await page.keyboard.press('Escape')
    await expectLog(app, [...refused, 'd:cancel'])
    await expect(page.locator('#d:modal')).toBeVisible()
  })

  test('goes by closedby: a click on the backdrop closes it with any only, Esc with all but none', async ({ app, page }) => {
    await app.goto()
    await app.open('d')
    await app.clearLog()
    await page.mouse.click(...OUTSIDE)
    await app.setProps('d', { closedby: 'none' })
    await page.keyboard.press('Escape')
    await app.setProps('d', { closedby: 'any' })
    await expect(page.locator('#d:modal')).toBeVisible()
    expect(await app.log()).toEqual([])
    await page.mouse.click(...OUTSIDE)
    await expectLog(app, CLOSED_BY_USER)
  })

  test('with closedby any stays open after a double click on what opens it', async ({ app, page }) => {
    await app.goto({ d: { closedby: 'any' } })
    await page.click('#open-d')
    await expect(page.locator('#d:modal')).toBeVisible()
    await app.clearLog()
    await page.mouse.down({ clickCount: 2 })
    await page.mouse.up({ clickCount: 2 })
    await expect(page.locator('#d:modal')).toBeVisible()
    expect(await app.log()).not.toContain('d:beforeClose')
    await page.mouse.click(...OUTSIDE)
    await app.expectEvent('d', 'closed')
  })

  test('with modal false leaves the page usable, and does not take Esc', async ({ app, page }) => {
    await app.goto({ d: { modal: false } })
    await app.open('d')
    await app.clearLog()
    await page.keyboard.press('Escape')
    await page.click('#page-button')
    await expect(page.locator('#page-button')).toHaveAttribute('data-clicks', '1')
    await expect(page.locator('#d[open]:not(:modal)')).toBeVisible()
    expect(await app.log()).toEqual([])
    await page.click('#d-close')
    await expectLog(app, ['d:beforeClose', 'd:update:false', 'd:closed'])
  })

  test('is closed by its form with the value of the button, without being asked', async ({ app, page }) => {
    await app.goto()
    await app.open('d')
    await app.clearLog()
    await page.click('#d-submit')
    await app.expectLog(['d:close(yes)', 'd:update:false', 'd:closed'])
    await expect(app.root('d')).toBeHidden()
  })

  test('has opened and closed only after its own transition', async ({ app, page, browserName }) => {
    await app.goto({ css: ['dialog-transition'] })
    await app.open('d')
    await app.close('d')
    const at = await page.evaluate(() => Object.fromEntries(fixture.samples.map(({ event, at }) => [event, at])))
    expect(at['d:opened'] - at['d:beforeOpen']).toBeGreaterThan(350)
    /** WebKit hides a dialog at once, whatever its styles say. */
    if (browserName !== 'webkit')
      expect(at['d:closed'] - at['d:beforeClose']).toBeGreaterThan(350)
  })

  test('gives the focus back to what opened it, also when it is removed or replaced by another one', async ({ app, page }) => {
    await app.goto()
    await page.evaluate(() => fixture.mount('e', false))
    await page.evaluate(() => fixture.setShow('e', true))
    const openByClick = async () => {
      await page.click('#open-d')
      await app.expectFocus('d-input')
    }
    await openByClick()
    await page.keyboard.press('Escape')
    await app.expectFocus('open-d')

    await openByClick()
    await page.evaluate(() => {
      fixture.mount('d', false)
      fixture.mount('e', true)
    })
    await app.expectFocus('e-open-a')
    await page.evaluate(() => fixture.mount('e', false))
    await app.expectFocus('open-d')
  })

  test('stays open when the browser reports its last closing only after it was opened again', async ({ app, page }) => {
    await app.goto()
    await app.open('d')
    await app.close('d')
    await app.clearLog()
    await page.evaluate(() => new Promise<void>((resolve) => {
      const dialog = document.querySelector<HTMLDialogElement>('#d')!
      const { port1, port2 } = new MessageChannel()
      /** The native `close` can be a frame late. Sent between all tasks, it also comes before the dialog is shown. */
      port1.onmessage = () => {
        if (dialog.open || fixture.log.includes('d:closed'))
          return resolve()
        dialog.dispatchEvent(new Event('close'))
        port2.postMessage(null)
      }
      fixture.setShow('d', true)
      port2.postMessage(null)
    }))
    await app.expectEvent('d', 'opened')
    await expect(page.locator('#d:modal')).toBeVisible()
  })

  test('locks the page only with lockScroll, until it has closed or is gone', async ({ app, page }) => {
    await app.goto({ e: { lockScroll: true } })
    await app.open('d')
    await app.expectLocked(false)
    await app.setProps('d', { lockScroll: true })
    await app.expectLocked()
    await page.keyboard.press('Escape')
    await app.expectEvent('d', 'closed')
    await app.expectLocked(false)

    await app.open('e')
    await app.expectLocked()
    await page.evaluate(() => fixture.mount('e', false))
    await expect(app.root('e')).toHaveCount(0)
    await app.expectLocked(false)
  })

  test('is still modal after it was moved, as with its item in a list that is sorted', async ({ app, page }) => {
    await app.goto()
    await page.click('#open-d')
    await app.expectEvent('d', 'opened')
    await app.root('d').evaluate(dialog => dialog.parentElement!.append(dialog))
    await expect(page.locator('#d:modal')).toBeVisible()
    await page.keyboard.press('Escape')
    await app.expectEvent('d', 'closed')
    await app.expectFocus('open-d')
  })

  test('stays closed when the page changes before the browser tells that it has closed', async ({ app, page }) => {
    await app.goto()
    await app.open('d')
    await page.evaluate(() => {
      document.querySelector<HTMLDialogElement>('#d')!.close()
      document.body.append(document.createElement('p'))
    })
    await app.expectEvent('d', 'closed')
    await expect(app.root('d')).toBeHidden()
  })

  test('stays below the one that opened over it when it is moved', async ({ app, page }) => {
    await app.goto()
    await app.open('d')
    await app.open('e')
    await app.root('d').evaluate(dialog => dialog.parentElement!.append(dialog))
    await app.expectOnTop('e')
    await page.click('#e-close')
    await app.expectEvent('e', 'closed')
    await app.expectOnTop('d')
  })

  for (const how of ['from the start', 'at once', 'one after the other']) {
    test(`is above the one it is declared in, opened ${how}`, async ({ app, page }) => {
      await app.goto({ inside: 'e-in-d', open: how === 'from the start' ? ['d', 'e'] : [] })
      if (how === 'at once') {
        await page.evaluate(() => {
          fixture.setShow('d', true)
          fixture.setShow('e', true)
        })
      }
      if (how === 'one after the other') {
        await app.open('d')
        await app.open('e')
      }
      await app.expectEvent('d', 'opened')
      await app.expectEvent('e', 'opened')
      await app.expectOnTop('e')
      await app.expectFocus('e-open-a')
      await page.click('#e-close')
      await app.expectEvent('e', 'closed')
      await app.expectOnTop('d')
      await page.click('#d-close')
      await app.expectEvent('d', 'closed')
      await page.click('#page-button')
      expect((await app.log()).filter(entry => /closed|:close\(/.test(entry)).sort()).toEqual(['d:close()', 'd:closed', 'e:close()', 'e:closed'])
    })
  }

  test('stays open when a file picker in it is cancelled', async ({ app, page, browserName }) => {
    await app.goto()
    await app.open('d')
    await app.clearLog()
    const file = page.locator('#d-file')
    await file.evaluate(input => input.addEventListener('cancel', () => fixture.log.push('picker cancelled')))
    if (browserName === 'chromium') {
      const session = await page.context().newCDPSession(page)
      await session.send('Page.setInterceptFileChooserDialog', { enabled: true, cancel: true })
      await file.click()
    }
    else {
      await file.evaluate(input => input.dispatchEvent(new Event('cancel', { bubbles: true })))
    }
    await expect.poll(() => app.log()).toContain('picker cancelled')
    expect(await app.log()).not.toContain('d:beforeClose')
    await expect(page.locator('#d:modal')).toBeVisible()
  })
})

test.describe('a modal over a dialog', () => {
  test('is in the dialog, covers the window and can be used', async ({ app, page }) => {
    await app.goto({ over: 'd' })
    await openWithModalOver(app)
    await expect(page.locator('#d #a')).toBeVisible()
    expect(await app.root('a').boundingBox()).toEqual({ x: 0, y: 0, width: 1000, height: 700 })
    await app.expectLocked()
    expect(await app.root('d').evaluate(dialog => dialog.style.overflowY)).toBe('hidden')
    await page.click('#a-close')
    await app.expectEvent('a', 'closed')
    await app.expectLocked(false)
    expect(await app.root('d').evaluate(dialog => dialog.style.overflowY)).toBe('')
    await expect(page.locator('#d:modal')).toBeVisible()
  })

  test('takes Esc, which leaves the dialog for the next one, and is in the body again without it', async ({ app, page }) => {
    await app.goto({ over: 'd' })
    await openWithModalOver(app)
    await app.clearLog()
    await page.keyboard.press('Escape')
    await expectLog(app, MODAL_CLOSED_BY_USER)
    await app.expectFocus('d-open-a')
    await app.clearLog()
    await page.click('#d-input')
    await page.keyboard.press('Escape')
    await expectLog(app, CLOSED_BY_USER)
    /** Declared in the dialog for good, it opens with that only. */
    if (app.platform.inPlace)
      return
    await app.open('a')
    await expect(page.locator('body > #a')).toBeVisible()
  })

  test('keeps Esc from the dialog also when it does not close itself', async ({ app, page }) => {
    for (const config of [{ a: { escToClose: false } }, { content: { a: 'stops-esc' as const } }]) {
      await app.goto({ over: 'd', ...config })
      await openWithModalOver(app)
      await app.clearLog()
      await page.click('#a-input')
      /** Twice, because a browser takes no refusal for the second. */
      await page.keyboard.press('Escape')
      await page.keyboard.press('Escape')
      await expect(page.locator('#d:modal')).toBeVisible()
      expect(await app.log()).toEqual([])
      await page.click('#a-close')
      await app.expectEvent('a', 'closed')
    }
  })

  test('lets Esc close a popover of the browser in it first, in a dialog, without one, and in a shadow root', async ({ app, page }) => {
    for (const where of ['dialog', 'page', 'shadow root']) {
      const over = where === 'dialog' ? 'd' : undefined
      await app.goto({ over })
      await (over ? openWithModalOver(app) : app.openByClick('a'))
      await page.evaluate((where) => {
        const menu = document.createElement('div')
        menu.id = 'menu'
        menu.popover = 'auto'
        const element = document.createElement('div')
        document.querySelector('#a .vfm__content')!.append(element)
        const parent = where === 'shadow root' ? element.attachShadow({ mode: 'open' }) : element
        parent.append(menu)
        menu.showPopover()
      }, where)
      await app.clearLog()
      await page.keyboard.press('Escape')
      await expect(page.locator('#menu')).toBeHidden()
      expect(await app.log()).toEqual([])
      await page.keyboard.press('Escape')
      await expectLog(app, MODAL_CLOSED_BY_USER)
    }
  })

  test('is all that a click outside closes, also with closedby any on the dialog', async ({ app, page }) => {
    await app.goto({ over: 'd', d: { closedby: 'any' } })
    await openWithModalOver(app)
    await app.clearLog()
    await page.mouse.click(...OUTSIDE)
    await expectLog(app, MODAL_CLOSED_BY_USER)
    await expect(app.root('a')).toHaveCount(0)
    await expect(page.locator('#d:modal')).toBeVisible()
    await page.mouse.click(...OUTSIDE)
    await app.expectEvent('d', 'closed')
  })

  test('is in the upper one of two dialogs, and Esc closes one at a time', async ({ app, page }) => {
    await app.goto({ over: 'e' })
    await page.click('#open-d')
    await app.expectEvent('d', 'opened')
    await page.click('#d-open-e')
    await app.expectEvent('e', 'opened')
    await page.click('#e-open-a')
    await app.expectFocus('content of a')
    await expect(page.locator('#e #a')).toBeVisible()
    const open = () => page.evaluate(() => fixture.opened())
    await expect.poll(open).toEqual(['d', 'e', 'a'])
    for (const left of [['d', 'e'], ['d'], []]) {
      await page.keyboard.press('Escape')
      await expect.poll(open).toEqual(left)
    }
  })

  test('covers the screen when a transform of the dialog would clip it, with no backdrop but its own overlay', async ({ app }) => {
    await app.goto({ over: 'd', css: ['transformed'] })
    await openWithModalOver(app)
    await expect.poll(() => app.root('a').boundingBox()).toEqual({ x: 0, y: 0, width: 1000, height: 700 })
    expect(await app.root('a').evaluate(root => getComputedStyle(root, '::backdrop').display)).toBe('none')
  })

  test('is not moved into the dialog with appendTo false, nor into one that leaves the page usable', async ({ app }) => {
    await app.goto({ a: { appendTo: false } })
    await app.open('d')
    await app.open('a')
    await expect(app.rootIn('main', 'a')).toHaveCount(1)

    await app.goto({ d: { modal: false } })
    await openWithModalOver(app)
    await expect(app.inPlace('a')).toBeVisible()
  })

  test('is not lost when the dialog closes first', async ({ app, page }) => {
    await app.goto({ over: 'd' })
    await openWithModalOver(app)
    await page.evaluate(() => fixture.setShow('d', false))
    await app.expectEvent('d', 'closed')
    /** It may have closed with the dialog, or be hidden with it when it is declared in there. */
    await expect.poll(() => page.evaluate((inPlace) => {
      const root = document.getElementById('a')
      return !root || (inPlace && !root.checkVisibility()) || root.contains(document.elementFromPoint(500, 350))
    }, app.platform.inPlace)).toBe(true)
    await app.close('a')
    await expect(app.root('a')).toHaveCount(0)
    await app.expectLocked(false)
    await page.click('#page-button')
    await expect(page.locator('#page-button')).toHaveAttribute('data-clicks', '1')
  })

  test('still has the focus when the dialog closes first and it moves into a place of its own', async ({ app, page }) => {
    test.skip(!!app.platform.inPlace, 'It stays where the page has written it.')
    await app.goto({ a: { appendTo: '#scroller' } })
    /** Not by clicks: giving the focus back to the button of the dialog, WebKit finds out that the page is not inert any more. */
    await app.open('d')
    await app.open('a')
    await app.expectFocus('content of a')
    await page.evaluate(() => fixture.setShow('d', false))
    await expect(page.locator('#scroller > #a')).toBeVisible()
    await app.expectFocus('content of a')
    await page.keyboard.press('Escape')
    await app.expectEvent('a', 'closed')
  })
})

test.describe('a dialog over a modal', () => {
  for (const dialogInside of [false, true]) {
    test(`has the keyboard to itself and gives it back, declared ${dialogInside ? 'in' : 'beside'} the modal`, async ({ app, page }) => {
      await app.goto({ dialogInside })
      await app.openByClick('a')
      await app.open('d')
      await expect(app.inPlace('a')).toHaveCount(1)
      await app.expectFocus('d-input')
      await page.keyboard.press('Tab')
      await app.expectFocus('d-input-2')
      await app.clearLog()
      await page.keyboard.press('Escape')
      await expectLog(app, CLOSED_BY_USER)

      await app.expectFocus('content of a')
      /** In one tick, because a trap that goes on focuses its content a moment later, even if it just let the focus out. */
      expect(await page.evaluate(() => {
        document.getElementById('page-input')!.focus()
        return document.activeElement!.matches('#a > .vfm__content')
      })).toBe(true)
      await page.keyboard.press('Escape')
      await app.expectEvent('a', 'closed')
    })
  }

  test('declared in the modal it stays on top of it, when that closes and opens again at once', async ({ app, page }) => {
    await app.goto({ dialogInside: true, a: { contentTransition: 'slow' } })
    await app.openByClick('a')
    await app.open('d')
    await page.evaluate(async () => {
      fixture.setShow('a', false)
      await new Promise(resolve => setTimeout(resolve))
      fixture.setShow('a', true)
    })
    await app.expectEvent('a', 'opened')
    await page.click('#d-close')
    await app.expectEvent('d', 'closed')
    await page.click('#a-close')
    await app.expectEvent('a', 'closed')
  })

  test('declared in the modal it can still be used, when that moves out of a dialog that closes', async ({ app, page }) => {
    test.skip(!!app.platform.inPlace, 'It stays where the page has written it.')
    await app.goto({ dialogInside: true })
    await app.open('e')
    await page.click('#e-open-a')
    await app.expectFocus('content of a')
    await app.open('d')
    await page.evaluate(() => fixture.setShow('e', false))
    await app.expectEvent('e', 'closed')
    await expect(page.locator('body > #a #d:modal')).toBeVisible()
    await page.click('#d-input')
    await page.click('#d-close')
    await app.expectEvent('d', 'closed')
    await page.click('#a-close')
    await app.expectEvent('a', 'closed')
  })
})
