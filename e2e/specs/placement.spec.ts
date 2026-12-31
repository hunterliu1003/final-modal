import type { Config } from '../shared/fixture'
import { expect, test } from '../support'

const CLOSED_BY_USER = ['a:beforeClose', 'a:update:false', 'a:closed']

test.describe('where a modal is rendered', () => {
  test('at the end of the body, or in the element that appendTo names', async ({ app, page }) => {
    test.skip(!!app.platform.inPlace, 'It stays where the page has written it.')
    await app.goto()
    await app.open('a')
    await expect(page.locator('body > #app ~ #a')).toBeVisible()
    await app.close('a')
    await app.setProps('a', { appendTo: '#scroller' })
    await app.open('a')
    await expect(page.locator('#scroller > #a')).toBeVisible()
  })

  test('where it is declared with appendTo false, and it can fill just the element around it', async ({ app, page }) => {
    await app.goto({ place: 'relative', a: { appendTo: false, style: { position: 'absolute' } } })
    await app.open('a')
    await expect(app.rootIn('#relative', 'a')).toBeVisible()
    const around = await page.locator('#relative').boundingBox()
    expect(around).toMatchObject({ width: 300, height: 200 })
    expect(await app.root('a').boundingBox()).toEqual(around)
  })

  test('covers the window of a page with a transform', async ({ app }) => {
    await app.goto({ css: ['transformed-page'] })
    await app.open('a')
    await expect.poll(() => app.root('a').boundingBox()).toEqual({ x: 0, y: 0, width: 1000, height: 700 })
  })

  test('is in the part of the page that is in full screen, and goes back to its place after that', async ({ app, page, platform }) => {
    test.skip(platform === 'web', 'It stays where the page has written it.')
    await app.goto()
    await page.locator('#page-button').evaluate((button) => {
      button.addEventListener('click', () => void document.getElementById('scroller')!.requestFullscreen())
    })
    await page.click('#page-button')
    await expect.poll(() => page.evaluate(() => document.fullscreenElement?.id)).toBe('scroller')
    await app.open('a')
    await page.click('#a-input')
    await page.evaluate(() => document.exitFullscreen())
    await expect(app.inPlace('a')).toBeVisible()
    await expect.poll(() => page.evaluate(() => !!document.activeElement!.closest('#a'))).toBe(true)
    await page.click('#a-close')
    await app.expectEvent('a', 'closed')
  })

  test('stays where it is when a part of the page goes into full screen later', async ({ app, page }) => {
    await app.goto({ a: { background: 'interactive', focusTrap: false } })
    await page.locator('#page-button').evaluate((button) => {
      button.addEventListener('click', () => void document.getElementById('scroller')!.requestFullscreen())
    })
    await app.open('a')
    await page.evaluate(() => {
      document.addEventListener('fullscreenchange', () => requestAnimationFrame(() => requestAnimationFrame(() => document.body.dataset.changed = '')))
    })
    await page.click('#page-button')
    await expect(page.locator('body[data-changed]')).toHaveCount(1)
    expect(await page.evaluate(() => document.fullscreenElement?.id)).toBe('scroller')
    await expect(page.locator('#scroller #a')).toHaveCount(0)
  })

  test('covers the window from an element that contains what is fixed', async ({ app, platform }) => {
    test.skip(platform === 'vue', 'It fills that element, as in 5.0.')
    await app.goto({ css: ['transformed'], place: 'relative', a: { appendTo: false } })
    await app.open('a')
    await expect.poll(() => app.root('a').boundingBox()).toEqual({ x: 0, y: 0, width: 1000, height: 700 })
  })

  test('moved while it is open by another appendTo, it keeps the keyboard', async ({ app, page }) => {
    await app.goto()
    await app.open('a')
    await app.expectFocus('content of a')
    await app.setProps('a', { appendTo: '#scroller' })
    await expect(page.locator('#scroller > #a')).toBeVisible()
    const hasFocus = () => page.evaluate(() => !!document.activeElement!.closest('#a'))
    await expect.poll(hasFocus).toBe(true)
    await page.focus('#page-input')
    await expect.poll(hasFocus).toBe(true)
    await page.focus('#a .vfm__content')
    for (const where of ['a-open-b', 'a-input', 'a-close', 'content of a']) {
      await page.keyboard.press('Tab')
      await app.expectFocus(where)
    }
  })

  test('back where it is declared with appendTo false while it is open, it keeps the keyboard', async ({ app, page }) => {
    await app.goto()
    await app.open('a')
    await app.expectFocus('content of a')
    await app.setProps('a', { appendTo: false })
    await expect(app.rootIn('main', 'a')).toBeVisible()
    await expect.poll(() => page.evaluate(() => !!document.activeElement!.closest('#a'))).toBe(true)
    await page.focus('#a .vfm__content')
    await page.keyboard.press('Tab')
    await app.expectFocus('a-open-b')
  })

  test('the one that opened last is on top, wherever it is declared', async ({ app, page }) => {
    await app.goto()
    await app.open('b')
    await app.open('a')
    await page.click('#a-close')
    await app.expectEvent('a', 'closed')
    await app.expectEvent('b', 'opened')
    await page.click('#b-close')
    await app.expectEvent('b', 'closed')
  })

  test('one that a popover opens is above it, and gives the focus back', async ({ app, page }) => {
    await app.goto()
    await page.evaluate(() => {
      const panel = document.createElement('div')
      panel.id = 'panel'
      panel.popover = 'manual'
      panel.style.cssText = 'inset: 0; width: 100%; height: 100%'
      const button = document.createElement('button')
      button.textContent = 'Open from the panel'
      button.addEventListener('click', () => fixture.setShow('a', true))
      panel.append(button)
      document.body.append(panel)
      panel.showPopover()
    })
    const button = page.getByText('Open from the panel')
    await button.click()
    await app.expectEvent('a', 'opened')
    await app.expectFocus('content of a')
    await page.click('#a-close')
    await app.expectEvent('a', 'closed')
    await expect(button).toBeFocused()
    await expect(page.locator('#panel')).toBeVisible()
  })

  test('one over a modal in the top layer goes to the top layer as well', async ({ app, page }) => {
    await app.goto()
    await app.open('a')
    await app.root('a').evaluate((root: HTMLElement) => {
      root.popover = 'manual'
      root.showPopover()
    })
    await app.open('b')
    await expect(page.locator('#b:popover-open')).toBeVisible()
    expect(await app.root('b').boundingBox()).toEqual({ x: 0, y: 0, width: 1000, height: 700 })
    /** Moved, it falls out of there, and a browser does not display it. */
    await app.root('b').evaluate(root => root.parentElement!.append(root))
    await page.click('#b-input')
    await page.mouse.click(20, 680)
    await app.expectEvent('b', 'closed')
    await app.expectEvent('a', 'opened')
    await page.click('#a-close')
    await app.expectEvent('a', 'closed')
  })
})

test.describe('a modal opened from code', () => {
  test('waits for a container when there is none, and warns after a second', async ({ app, page }) => {
    test.skip(!app.platform.needsContainer, 'There is no container to wait for.')
    const warning = /A modal opened from code does not show up/
    app.allow(warning)
    await app.goto({ containers: 0 })
    const result = page.evaluate(() => fixture.handle('h').open())
    await expect.poll(() => app.problems).toEqual([expect.stringMatching(warning)])
    expect(await page.evaluate(() => fixture.handle('h').status())).toBe('closed')
    await page.evaluate(() => fixture.mountContainer(0, true))
    expect(await result).toBe('opened')
    await expect(app.root('h')).toBeVisible()
  })

  test('is rendered once by two containers, and stays when the first of them goes', async ({ app, page }) => {
    test.skip(!app.platform.needsContainer, 'There is no container.')
    await app.goto({ containers: 2 })
    await page.evaluate(() => fixture.handle('h').open())
    await expect(app.root('h')).toHaveCount(1)
    await page.evaluate(() => fixture.mountContainer(0, false))
    /** The other container mounts it again. */
    await app.expectLog(['h:beforeOpen', 'h:opened', 'h:beforeOpen', 'h:opened'])
    await expect(app.root('h')).toHaveCount(1)
    await app.expectLocked()
    expect(await page.evaluate(() => fixture.handle('h').close())).toBe('closed')
    await app.expectLocked(false)
  })

  test('goes with the component that created it, without events, and can still be opened afterwards', async ({ app, page }) => {
    await app.goto()
    await page.evaluate(() => fixture.handle('h').open())
    await app.clearLog()
    await page.evaluate(() => fixture.mount('page', false))
    await expect(app.root('h')).toHaveCount(0)
    await app.expectLocked(false)
    expect(await app.log()).toEqual([])
    expect(await page.evaluate(() => fixture.handle('h').open())).toBe('opened')
    await expect(app.root('h')).toBeVisible()
  })

  test('open when the page goes, it does not keep the page from hearing of that', async ({ app, page, platform }) => {
    test.skip(platform !== 'angular', 'It does not render next to the component that creates it.')
    await app.goto()
    await page.evaluate(() => fixture.handle('h').open())
    await page.evaluate(() => fixture.mount('page', false))
    await expect(app.root('h')).toHaveCount(0)
    expect(await page.evaluate(() => fixture.hookCalls)).toEqual(['page goes'])
  })

  test('shows what changes in its options at once, and keeps the focus where it is', async ({ app, page }) => {
    await app.goto()
    await page.click('#open-h')
    await app.expectEvent('h', 'opened')
    await app.expectFocus('content of h')
    await page.focus('#h-input')
    await app.clearLog()
    await app.setProps('h', { attributes: { 'data-step': '2' }, text: 'Second step' })
    await expect(app.root('h')).toHaveAttribute('data-step', '2')
    await expect(page.locator('#h-text')).toHaveText('Second step')
    expect(await app.focused()).toBe('h-input')
    expect(await app.log()).toEqual([])
  })

  test('before the app starts shows once it has', async ({ app, page }) => {
    await app.goto({ outside: true })
    await expect(app.root('o')).toBeVisible()
    await app.expectLocked()
    await page.click('#o-close')
    await expect(app.root('o')).toHaveCount(0)
    await app.expectLocked(false)
  })

  test('says what is missing when the app has not installed the manager', async ({ app, page }) => {
    const { missingManager } = app.platform
    test.skip(!missingManager, 'There is nothing to install.')
    await app.goto({ manager: false, containers: 0 })
    expect(await page.evaluate(() => fixture.handle('h').open().catch(String))).toMatch(missingManager!)
  })
})

test('an id is told apart by its type, and of two modals with the same id the first answers', async ({ app, page }) => {
  await app.goto({ a: { modalId: 1 }, b: { modalId: '1' }, c: { modalId: 1 } })
  expect(await page.evaluate(() => fixture.open('1'))).toBe('opened')
  await expect(app.root('b')).toBeVisible()
  await expect(app.root('a')).toHaveCount(0)
  expect(await page.evaluate(() => fixture.open(1))).toBe('opened')
  await expect(app.root('a')).toBeVisible()
  await expect(app.root('c')).toHaveCount(0)
})

test.describe('in a part of the page that is hidden and comes back', () => {
  test.beforeEach(({ app }) => {
    test.skip(app.platform.hidesTrees !== true, 'A hidden part does not keep its state.')
  })

  test('an open modal goes with it and gives the page back, without events', async ({ app, page }) => {
    await app.goto({ hideable: true })
    await app.openByClick('a')
    await app.clearLog()
    await page.evaluate(() => fixture.hide(true))
    await app.expectLocked(false)
    await app.expectFocus('open-a')
    await page.keyboard.press('Escape')
    await expect(app.root('a')).toBeHidden()
    await page.click('#page-button')
    await expect(page.locator('#page-button')).toHaveAttribute('data-clicks', '1')
    expect(await app.log()).toEqual([])
  })

  test('an open modal is back with it: open, over a locked page, and with the focus', async ({ app, page }) => {
    await app.goto({ hideable: true })
    await app.openByClick('a')
    await app.clearLog()
    await page.evaluate(() => fixture.hide(true))
    await app.expectLocked(false)
    await page.evaluate(() => fixture.hide(false))
    await expect(app.content('a')).toBeVisible()
    await app.expectLocked()
    await app.expectFocus('content of a')
    await page.focus('#page-input')
    await app.expectFocus('content of a')
    expect(await app.log()).toEqual([])
    await page.keyboard.press('Escape')
    await app.expectLog(CLOSED_BY_USER)
    await app.expectLocked(false)
  })

  test('an open dialog goes and comes back in the same way', async ({ app, page }) => {
    await app.goto({ hideable: true })
    await page.click('#open-d')
    await app.expectEvent('d', 'opened')
    await app.clearLog()
    await page.evaluate(() => fixture.hide(true))
    await expect(app.root('d')).toBeHidden()
    await page.click('#page-button')
    await expect(page.locator('#page-button')).toHaveAttribute('data-clicks', '1')
    await page.evaluate(() => fixture.hide(false))
    await expect(page.locator('#d:modal')).toBeVisible()
    await app.expectFocus('d-input')
    expect(await app.log()).toEqual([])
    await page.keyboard.press('Escape')
    await app.expectEvent('d', 'closed')
    await expect(app.root('d')).toBeHidden()
  })

  for (const name of ['a', 'd'] as const) {
    test(`the field of ${name === 'a' ? 'a modal' : 'a dialog'} that had the focus gets the next letters as well`, async ({ app, page }) => {
      await app.goto({ hideable: true, content: { [name]: 'inputs' } })
      await app.open(name)
      await page.click(`#${name}-two`)
      await page.keyboard.type('a')
      await page.evaluate(() => fixture.hide(true))
      await expect.poll(() => app.focused()).not.toBe(`${name}-two`)
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      await page.evaluate(() => fixture.hide(false))
      await expect(app.root(name)).toBeVisible()
      await app.expectFocus(`${name}-two`)
      await page.keyboard.type('bc')
      await expect(page.locator(`#${name}-two`)).toHaveValue('abc')
    })
  }

  test('a modal that was still opening reports that it has opened only once it is back', async ({ app, page }) => {
    await app.goto({ hideable: true, a: { contentTransition: 'slow' } })
    await page.evaluate(async () => {
      const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
      fixture.setShow('a', true)
      await wait(100)
      fixture.hide(true)
      /** Longer than the transition takes. */
      await wait(500)
      fixture.log.push('back')
      fixture.hide(false)
    })
    await app.expectLog(['a:beforeOpen', 'back', 'a:opened'])
    await app.expectLocked()
    await app.expectFocus('content of a')

    await page.evaluate(() => fixture.hide(true))
    await app.expectLocked(false)
    await page.evaluate(() => fixture.hide(false))
    await app.expectFocus('content of a')
    expect(await app.log()).toEqual(['a:beforeOpen', 'back', 'a:opened'])
  })

  test('a modal that its owner opens or closes meanwhile is open or closed once it is back', async ({ app, page }) => {
    await app.goto({ hideable: true })
    await page.evaluate(() => fixture.hide(true))
    await page.evaluate(() => fixture.setShow('a', true))
    await expect(app.root('a')).toBeHidden()
    await page.click('#page-button')
    await page.evaluate(() => fixture.hide(false))
    await app.expectEvent('a', 'opened')
    await expect(app.content('a')).toBeVisible()
    await app.expectLocked()
    await app.expectFocus('content of a')

    await page.evaluate(() => fixture.hide(true))
    await app.expectLocked(false)
    await page.evaluate(() => fixture.setShow('a', false))
    await page.evaluate(() => fixture.hide(false))
    await app.expectEvent('a', 'closed')
    await expect(app.root('a')).toHaveCount(0)
    await app.expectLocked(false)
  })

  test('a modal that its owner closed meanwhile can be opened later', async ({ app, page }) => {
    await app.goto({ hideable: true })
    await app.open('a')
    await page.evaluate(() => fixture.hide(true))
    await app.expectLocked(false)
    await page.evaluate(() => fixture.setShow('a', false))
    await page.click('#page-button')
    await page.evaluate(() => fixture.hide(false))
    await app.expectEvent('a', 'closed')
    await app.open('a')
    await expect(app.content('a')).toBeVisible()
    await app.expectLocked()
  })

  test('a modal from code that is closed meanwhile is closed once it is back', async ({ app, page }) => {
    await app.goto({ hideable: true })
    await page.evaluate(() => fixture.handle('h').open())
    await page.evaluate(() => fixture.hide(true))
    await page.evaluate(() => fixture.rendered?.())
    const closing = page.evaluate(() => fixture.handle('h').close())
    await page.evaluate(() => fixture.hide(false))
    await closing
    /** Only what is back opens. */
    await app.open('a')
    await expect(app.root('h')).toHaveCount(0)
  })

  test('a modal that its owner opens meanwhile is above the one that was open before', async ({ app, page }) => {
    await app.goto({ hideable: true })
    await app.open('b')
    await app.expectFocus('content of b')
    await page.evaluate(() => fixture.hide(true))
    await app.expectLocked(false)
    await page.evaluate(() => fixture.setShow('a', true))
    await page.evaluate(() => fixture.hide(false))
    await app.expectEvent('a', 'opened')
    await app.expectFocus('content of a')
    await page.keyboard.press('Escape')
    await app.expectEvent('a', 'closed')
    await app.expectEvent('b', 'opened')
    await app.expectFocus('content of b')
  })

  const orders: [title: string, below: 'a' | 'b', top: 'a' | 'b', config: Config][] = [
    ['opened in the order of their declaration', 'a', 'b', {}],
    ['opened against the order of their declaration', 'b', 'a', {}],
    ['one declared in the other', 'a', 'b', { inside: 'b-in-a' }],
  ]
  for (const [title, below, top, config] of orders) {
    test(`two open modals are back in the order they had: ${title}`, async ({ app, page }) => {
      await app.goto({ hideable: true, ...config })
      await app.open(below)
      await app.expectFocus(`content of ${below}`)
      await app.open(top)
      await app.expectFocus(`content of ${top}`)
      await page.evaluate(() => fixture.hide(true))
      await app.expectLocked(false)
      await page.evaluate(() => fixture.hide(false))
      await app.expectLocked()
      /** WebKit may leave the focus in what is hidden, so only a modal that takes it back proves something. */
      await page.focus('#page-input')
      await app.expectFocus(`content of ${top}`)
      await page.keyboard.press('Escape')
      await app.expectEvent(top, 'closed')
      await app.expectEvent(below, 'opened')
      await app.expectFocus(`content of ${below}`)
      await page.keyboard.press('Escape')
      await app.expectEvent(below, 'closed')
      await app.expectLocked(false)
    })
  }
})

test.describe('in a part of the page that is hidden, whether it keeps its state or not', () => {
  test.beforeEach(({ app }) => {
    test.skip(!app.platform.hidesTrees, 'Nothing hides a part of the page.')
  })

  test('a modal that is added to it open waits until it is back', async ({ app, page }) => {
    await app.goto({ hideable: true })
    await page.evaluate(() => fixture.mount('a', false))
    await page.evaluate(() => fixture.hide(true))
    await page.evaluate(() => {
      fixture.setShow('a', true)
      fixture.mount('a', true)
    })
    await page.click('#page-button')
    await expect(page.locator('#page-button')).toHaveAttribute('data-clicks', '1')
    await expect(app.root('a')).toBeHidden()
    await app.expectLocked(false)
    expect(await app.log()).not.toContain('a:opened')
    await page.evaluate(() => fixture.hide(false))
    await app.expectEvent('a', 'opened')
    await expect(app.content('a')).toBeVisible()
    await app.expectLocked()
    await app.expectFocus('content of a')
  })

  test('of two open dialogs the upper one is back on top', async ({ app, page }) => {
    await app.goto({ hideable: true })
    await app.open('d')
    await app.open('e')
    await page.evaluate(() => fixture.hide(true))
    await expect(app.root('e')).toBeHidden()
    await page.evaluate(() => fixture.hide(false))
    await app.expectOnTop('e')
    await page.click('#e-close')
    await app.expectEvent('e', 'closed')
    await page.click('#d-close')
    await app.expectEvent('d', 'closed')
  })
})

test.describe('in a part of the page that starts anew when it comes back', () => {
  test.beforeEach(({ app }) => {
    test.skip(app.platform.hidesTrees !== 'anew', 'A hidden part keeps its state, or nothing hides one.')
  })

  for (const [what, name] of [['modal', 'a'], ['dialog', 'd']] as const) {
    test(`an open ${what} gives the page back, and opens once more`, async ({ app, page }) => {
      await app.goto({ hideable: true })
      await page.focus('#open-a')
      await app.open(name)
      await app.clearLog()
      await page.evaluate(() => fixture.hide(true))
      await app.expectLocked(false)
      await app.expectFocus('open-a')
      await page.evaluate(() => fixture.hide(false))
      await app.expectEvent(name, 'opened')
      expect(await app.log()).toContain(`${name}:beforeOpen`)
      await expect(app.root(name)).toBeVisible()
      await app.expectLocked(name === 'a')
      await app.expectFocus(name === 'a' ? 'content of a' : 'd-input')
      await page.keyboard.press('Escape')
      await app.expectEvent(name, 'closed')
      await expect(app.root(name)).toBeHidden()
      await app.expectLocked(false)
      await app.expectFocus('open-a')
    })
  }
})
