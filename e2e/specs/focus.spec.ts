import type { Props } from '../shared/fixture'
import type { App } from '../support'
import { expect, test } from '../support'

/** The log at the moment an element gets the focus. */
async function logAtFocus(app: App, selector: string) {
  const log = await app.page.waitForFunction(selector => document.activeElement!.matches(selector) && [...fixture.log], selector)
  return log.jsonValue()
}

/** Waits as well for the timer in which a trap gives the focus back: it can come after the modal is gone. */
async function closeWithEsc(app: App, name: 'a' | 'b') {
  await app.page.keyboard.press('Escape')
  await expect(app.root(name)).toHaveCount(0)
  await app.page.evaluate(() => new Promise(resolve => setTimeout(resolve)))
}

test.describe('focus while a modal is open', () => {
  test('opening moves the focus to the content while it still enters, without a focus ring', async ({ app, page }) => {
    await app.goto({ a: { contentTransition: 'slow' } })
    /** With the keyboard, after which a browser does show the ring. */
    await page.press('#open-a', 'Enter')
    expect(await logAtFocus(app, '.vfm__content')).toEqual(['a:beforeOpen'])
    await expect(app.content('a')).toHaveCSS('outline-style', 'none')
  })

  test('Tab and Shift+Tab go round inside the modal', async ({ app, page }) => {
    await app.goto({ content: { a: 'inputs' } })
    await app.openByClick('a')
    for (const [key, where] of [
      ['Tab', 'a-one'],
      ['Tab', 'a-two'],
      ['Tab', 'content of a'],
      ['Shift+Tab', 'a-two'],
      ['Shift+Tab', 'a-one'],
      ['Shift+Tab', 'content of a'],
    ]) {
      await page.keyboard.press(key)
      await app.expectFocus(where)
    }
  })

  test('Tab stays on the content of a modal without controls', async ({ app, page }) => {
    await app.goto({ content: { a: 'text' } })
    await app.openByClick('a')
    for (const key of ['Tab', 'Tab', 'Shift+Tab']) {
      await page.keyboard.press(key)
      expect(await app.focused()).toBe('content of a')
    }
  })

  test('Tab goes into a frame after the last control, and comes back from there', async ({ app, page }) => {
    await app.goto({ content: { a: 'inputs' } })
    await app.open('a')
    await app.content('a').evaluate((content) => {
      const frame = Object.assign(document.createElement('iframe'), { id: 'video', srcdoc: '<input>' })
      const hidden = Object.assign(document.createElement('iframe'), { width: '0', height: '0' })
      content.append(frame, hidden)
    })
    await page.frameLocator('#video').locator('input').waitFor()
    const visited: (string | undefined)[] = []
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab')
      visited.push(await page.evaluate(() => document.activeElement?.id))
    }
    expect(visited.filter(id => id === 'video').length).toBeGreaterThan(1)
    /** After the frame, the page ends, and nothing has the focus before the next one. */
    expect(await page.evaluate(ids => ids.filter(id => id && !document.getElementById(id)!.closest('#a')), visited)).toEqual([])
  })

  test('focus that a script moves out comes back, and goes to the content when the element that had it is removed', async ({ app, page }) => {
    await app.goto()
    await app.openByClick('a')
    await page.focus('#a-input')
    await page.focus('#page-input')
    await app.expectFocus('a-input')
    await page.locator('#a-input').evaluate(input => input.remove())
    await app.expectFocus('content of a')
  })

  test('initialFocus gets the focus, with its text selected', async ({ app, page }) => {
    await app.goto({ a: { focusTrap: { initialFocus: '#a-input' } } })
    await app.open('a')
    await app.expectFocus('a-input')
    await page.keyboard.type('bye')
    await expect(page.locator('#a-input')).toHaveValue('bye')
  })

  test('initialFocus is looked for in the modal first, and the content is no stop of the Tab key then', async ({ app, page }) => {
    await app.goto({ content: { a: 'inputs' }, a: { focusTrap: { initialFocus: 'input' } } })
    await app.open('a')
    for (const where of ['a-one', 'a-two', 'a-one']) {
      await app.expectFocus(where)
      await page.keyboard.press('Tab')
    }
  })

  test('with autofocus, the content is no stop of the Tab key either', async ({ app, page }) => {
    test.skip(!app.platform.inPlace, 'Only the content of a custom element tells it by an attribute.')
    await app.goto({ content: { a: 'focus-on-mount' } })
    await app.open('a')
    /** Tab only stays in the modal once the trap has started, which is a frame later. */
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve))))
    for (const where of ['a-input', 'a-close', 'a-input']) {
      await app.expectFocus(where)
      await page.keyboard.press('Tab')
    }
  })

  test('the content gets the focus when initialFocus matches nothing', async ({ app }) => {
    await app.goto({ a: { focusTrap: { initialFocus: '#nope' } } })
    await app.open('a')
    await app.expectFocus('content of a')
  })

  test('initialFocus: false leaves the focus where it is until Tab brings it in', async ({ app, page }) => {
    await app.goto({ a: { contentTransition: 'vfm-fade', focusTrap: { initialFocus: false } } })
    await page.press('#open-a', 'Enter')
    await app.expectEvent('a', 'opened')
    expect(await app.focused()).toBe('open-a')
    await page.keyboard.press('Tab')
    await app.expectFocus('a-open-b')
  })

  test('while it is open, a modal can take the keyboard from the page behind, and give it back', async ({ app, page }) => {
    const beside: Props = { background: 'interactive', focusTrap: false }
    await app.goto({ a: beside })
    await page.click('#open-a')
    await app.expectEvent('a', 'opened')
    await page.focus('#page-input')
    await app.setProps('a', { background: 'non-interactive', focusTrap: {} })
    await app.expectFocus('content of a')
    await page.focus('#page-input')
    await app.expectFocus('content of a')
    await app.setProps('a', beside)
    await page.focus('#page-input')
    await page.keyboard.press('Tab')
    expect(await page.evaluate(() => !!document.activeElement!.closest('#a'))).toBe(false)

    await page.focus('#a-input')
    await app.setProps('a', { focusTrap: {} })
    await closeWithEsc(app, 'a')
    await app.expectFocus('open-a')
  })

  for (const [what, where, kind, props] of [
    ['content', '.vfm__content', 'default', { contentStyle: { height: '300px' } }],
    ['what gets the focus first in content', '#a-close', 'default', { contentStyle: { height: '40px', overflow: 'auto' }, focusTrap: { initialFocus: '#a-close' } }],
    ['what has autofocus in content', '#a-input', 'focus-on-mount', { contentStyle: { height: '300px' } }],
  ] as const) {
    test(`${what} that comes in from outside does not scroll the pages around it`, async ({ app, page }) => {
      test.skip(kind === 'focus-on-mount' && !app.platform.inPlace, 'Only the content of a custom element tells it by an attribute.')
      const config = { content: { a: kind }, a: { ...props, contentTransition: 'vfm-slide-down', contentStyle: { position: 'absolute', inset: 'auto 0 0', ...props.contentStyle } } }
      await page.route('**/around', route => route.fulfill({
        contentType: 'text/html',
        body: `<iframe src="/?config=${encodeURIComponent(JSON.stringify(config))}" style="width: 100%; height: 600px"></iframe><div style="height: 2000px"></div>`,
      }))
      await page.goto('/around')
      const frame = page.frames()[1]
      await frame.click('#open-a')
      await expect(frame.locator(`#a ${where}`)).toBeFocused()
      await expect.poll(() => frame.evaluate(() => fixture.log.at(-1))).toBe('a:opened')
      expect(await Promise.all(page.frames().map(place => place.evaluate(() => scrollY)))).toEqual([0, 0])
      await expect(frame.locator(`#a ${where}`)).toBeInViewport({ ratio: 1 })
    })
  }

  test('focusTrap: false leaves the focus alone', async ({ app, page }) => {
    await app.goto({ a: { contentTransition: 'vfm-fade', focusTrap: false } })
    await page.press('#open-a', 'Enter')
    await app.expectEvent('a', 'opened')
    expect(await app.focused()).toBe('open-a')
    await page.focus('#a-input')
    await page.focus('#page-input')
    expect(await app.focused()).toBe('page-input')
    await page.click('#a-close')
    await app.expectEvent('a', 'closed')
    expect(await app.focused()).not.toBe('open-a')
  })

  test('content that focuses itself keeps the focus, and closing still gives it back to the opener', async ({ app, page }) => {
    await app.goto({ a: { contentTransition: 'vfm-fade' }, content: { a: 'focus-on-mount' } })
    await page.press('#open-a', 'Enter')
    await app.expectEvent('a', 'opened')
    expect(await app.focused()).toBe('a-input')
    await page.keyboard.press('Escape')
    await app.expectFocus('open-a')
  })

  test('the page cannot take the focus out of a closed shadow root', async ({ app, page }) => {
    await app.goto({ b: { appendTo: 'closed shadow root' } })
    await app.openByClick('a')
    await app.open('b')
    /** All that the page can see of it. */
    await app.expectFocus('div')
    await page.focus('#page-input')
    await app.expectFocus('div')
    await page.keyboard.press('Escape')
    await app.expectEvent('b', 'closed')
    await app.expectFocus('content of a')
  })
})

test.describe('focus after a modal has closed', () => {
  test('a field that gets the focus back keeps its text when the next key is pressed', async ({ app, page }) => {
    await app.goto()
    for (const [field, modal] of [['page-input', 'a'], ['a-input', 'b']] as const) {
      await page.fill(`#${field}`, 'text')
      await app.open(modal)
      await app.expectFocus(`content of ${modal}`)
      await page.keyboard.press('Escape')
      await app.expectFocus(field)
      await page.keyboard.type('x')
      await expect(page.locator(`#${field}`)).toHaveValue(/text/)
      if (field === 'page-input')
        await app.open('a')
    }
  })

  test('a field that got disabled meanwhile leaves the focus to the content of its modal', async ({ app, page }) => {
    await app.goto()
    await app.open('a')
    await page.focus('#a-input')
    await app.open('b')
    await app.expectFocus('content of b')
    await page.locator('#a-input').evaluate((input: HTMLInputElement) => input.disabled = true)
    await page.keyboard.press('Escape')
    await app.expectFocus('content of a')
  })

  test('the focus goes back to where it was in the modal below, without a detour', async ({ app, page }) => {
    await app.goto({ a: { focusTrap: { initialFocus: '#a-open-b' } } })
    await app.open('a')
    await app.expectFocus('a-open-b')
    await page.focus('#a-input')
    await app.open('b')
    await app.expectFocus('content of b')
    await page.evaluate(() => document.addEventListener('focusin', event => fixture.log.push(`focus on ${(event.target as Element).id}`)))
    await app.clearLog()
    await page.keyboard.press('Escape')
    await app.expectFocus('a-input')
    await app.expectEvent('b', 'closed')
    expect((await app.log()).filter(entry => entry.startsWith('focus'))).toEqual(['focus on a-input'])
  })

  test('the button that opened the modal gets the focus back as soon as the leave starts', async ({ app, page }) => {
    await app.goto({ a: { contentTransition: 'slow' } })
    await app.openByClick('a')
    await app.clearLog()
    await page.click('#a-close')
    expect(await logAtFocus(app, '#open-a')).toEqual(['a:beforeClose', 'a:update:false'])
  })

  test('a button that a click does not focus gets it back too, from the first click on the page', async ({ app, page }) => {
    await app.goto()
    /** What every button in Safari is like. */
    await page.locator('#open-a').evaluate(button => button.addEventListener('mousedown', event => event.preventDefault()))
    await app.openByClick('a')
    await closeWithEsc(app, 'a')
    expect(await app.focused()).toBe('open-a')
  })

  test('a modal kept mounted gives the focus back to its latest opener', async ({ app, page }) => {
    await app.goto({ a: { keepMounted: true } })
    await page.locator('#page-button').evaluate(button => button.addEventListener('click', () => fixture.setShow('a', true)))
    for (const opener of ['open-a', 'page-button']) {
      await page.click(`#${opener}`)
      await app.expectFocus('content of a')
      await page.keyboard.press('Escape')
      await app.expectEvent('a', 'closed')
      await app.expectFocus(opener)
    }
  })

  test('modals kept mounted that take turns, as the steps of a wizard do, give it back to what opened the first one', async ({ app, page }) => {
    await app.goto({ a: { keepMounted: true }, b: { keepMounted: true } })
    await app.openByClick('a')
    for (const [button, from, to, focused] of [['a-open-b', 'a', 'b', 'content of b'], ['b-input', 'b', 'a', 'a-open-b']] as const) {
      await page.locator(`#${button}`).evaluate((button, [from, to]) => button.addEventListener('click', () => {
        fixture.setShow(from, false)
        fixture.setShow(to, true)
      }), [from, to] as const)
      await page.click(`#${button}`)
      await app.expectEvent(from, 'closed')
      await app.expectFocus(focused)
    }
    await page.keyboard.press('Escape')
    await app.expectEvent('a', 'closed')
    await app.expectFocus('open-a')
  })

  test('a modal that opens as soon as another one has closed gives it back to what opened that one', async ({ app, page }) => {
    await app.goto({ a: { keepMounted: true } })
    await app.openByClick('a')
    await page.evaluate(() => fixture.onEvent('a', 'closed', { open: 'b', once: true }))
    await page.click('#a-close')
    await app.expectFocus('content of b')
    await page.keyboard.press('Escape')
    await app.expectEvent('b', 'closed')
    await app.expectFocus('open-a')
  })

  test('modals that replace each other in the page, as the steps of a wizard can, give it back to what opened the first one', async ({ app, page }) => {
    await app.goto()
    await page.evaluate(() => fixture.mount('b', false))
    await page.evaluate(() => fixture.setShow('b', true))
    await app.openByClick('a')
    for (const [from, to] of [['a', 'b'], ['b', 'a']] as const) {
      await page.locator(`#${from}-input`).evaluate((input, [from, to]) => input.addEventListener('keydown', () => {
        fixture.mount(from, false)
        fixture.mount(to, true)
      }), [from, to] as const)
      await page.focus(`#${from}-input`)
      await page.keyboard.press('ArrowDown')
      await app.expectFocus(`content of ${to}`)
    }
    await page.keyboard.press('Escape')
    await app.expectEvent('a', 'closed')
    await app.expectFocus('open-a')
  })

  for (const next of ['b', undefined] as const) {
    test(`a modal that is taken away before it has trapped the focus gives it back${next ? ', past the one that takes its place' : ''}`, async ({ app, page }) => {
      await app.goto({ content: { a: 'focus-on-mount' } })
      await page.evaluate(() => fixture.mount('b', false))
      await page.evaluate(() => fixture.setShow('b', true))
      await page.focus('#open-a')
      await page.evaluate(async (next) => {
        const { requestAnimationFrame } = window
        /** As on a page that is busy: the trap starts in a frame. */
        window.requestAnimationFrame = () => 0
        fixture.setShow('a', true)
        while (document.activeElement?.id !== 'a-input')
          await new Promise(resolve => setTimeout(resolve))
        window.requestAnimationFrame = requestAnimationFrame
        fixture.mount('a', false)
        if (next)
          fixture.mount(next, true)
      }, next)
      if (next) {
        await app.expectFocus(`content of ${next}`)
        await page.keyboard.press('Escape')
        await app.expectEvent(next, 'closed')
      }
      await app.expectFocus('open-a')
    })
  }

  test('content that focuses itself gives it back, also before the modal has trapped the focus', async ({ app, page }) => {
    await app.goto({ content: { a: 'focus-on-mount' } })
    await page.focus('#open-a')
    await page.evaluate(async () => {
      const { requestAnimationFrame } = window
      /** As on a page that is busy: the trap starts in a frame. */
      window.requestAnimationFrame = () => 0
      fixture.setShow('a', true)
      while (document.activeElement?.id !== 'a-input')
        await new Promise(resolve => setTimeout(resolve))
      fixture.setShow('a', false)
      window.requestAnimationFrame = requestAnimationFrame
    })
    await app.expectEvent('a', 'closed')
    await app.expectFocus('open-a')
  })

  test('the focus ends on the body without an opener, or with one that is hidden or gone', async ({ app, page }) => {
    await app.goto()
    await app.open('a')
    await app.expectFocus('content of a')
    await closeWithEsc(app, 'a')
    expect(await app.focused()).toBe('body')

    const opener = page.locator('#open-a')
    await app.openByClick('a')
    await opener.evaluate(button => button.style.display = 'none')
    await closeWithEsc(app, 'a')
    expect(await app.focused()).toBe('body')

    await opener.evaluate(button => button.style.display = '')
    await app.openByClick('a')
    await opener.evaluate(button => button.remove())
    await closeWithEsc(app, 'a')
    expect(await app.focused()).toBe('body')
  })

  for (const name of ['a', 'd'] as const) {
    test(`the button of a menu gets it back from ${name === 'a' ? 'a modal' : 'a dialog'} that an item of the menu has opened`, async ({ app, page }) => {
      await app.goto()
      await page.evaluate((name) => {
        const button = document.createElement('button')
        button.id = 'menu-button'
        button.style.cssText = 'position: fixed; top: 0; right: 0'
        button.textContent = 'Menu'
        /** As in Safari, where a click does not focus it. */
        button.onmousedown = e => e.preventDefault()
        button.onclick = () => {
          document.querySelector('[role=menu]')?.remove()
          const menu = document.createElement('div')
          menu.setAttribute('role', 'menu')
          menu.style.cssText = 'position: fixed; top: 30px; right: 0'
          for (const end of ['gone', 'gone-later', 'hidden']) {
            const item = document.createElement('button')
            item.id = end
            item.textContent = end
            item.onclick = () => {
              if (end === 'gone')
                menu.remove()
              if (end === 'gone-later')
                setTimeout(() => menu.remove(), 100)
              if (end === 'hidden')
                menu.style.display = 'none'
              fixture.setShow(name, true)
            }
            menu.append(item)
          }
          document.body.append(menu)
          menu.querySelector('button')!.focus()
        }
        document.body.append(button)
      }, name)
      const pressAfterSubmenu = async () => {
        await page.evaluate(() => {
          const item = document.querySelector<HTMLElement>('#gone')!
          const submenu = document.createElement('div')
          submenu.setAttribute('role', 'menu')
          submenu.append(document.createElement('button'))
          document.body.append(submenu)
          submenu.querySelector('button')!.focus()
          item.focus()
          submenu.remove()
        })
        await page.click('#gone')
      }
      const pressAfterModal = async () => {
        /** What was pressed opens a modal only until the next key. */
        await page.keyboard.press('ArrowDown')
        await app.expectFocus('gone')
        await app.open('b')
        await app.expectFocus('content of b')
        await closeWithEsc(app, 'b')
        await app.expectFocus('gone')
        await page.click('#gone')
      }
      for (const press of [() => page.keyboard.press('Enter'), () => page.click('#gone'), () => page.click('#gone-later'), () => page.click('#hidden'), pressAfterSubmenu, pressAfterModal]) {
        await page.click('#menu-button')
        await press()
        await app.expectEvent(name, 'opened')
        await expect(page.locator('[role=menu]:visible')).toHaveCount(0)
        if (name === 'a')
          await app.expectFocus('content of a')
        await page.keyboard.press('Escape')
        await app.expectEvent(name, 'closed')
        await app.expectFocus('menu-button')
      }
    })
  }

  test('a modal that has closed is not kept in memory when nothing gets the focus back', async ({ app, page }) => {
    await app.goto()
    const closed = await page.evaluateHandle((): WeakRef<Element>[] => [])
    for (let i = 0; i < 10; i++) {
      await app.open('a')
      await app.expectFocus('content of a')
      await closed.evaluate(refs => refs.push(new WeakRef(document.querySelector('#a')!)))
      await closeWithEsc(app, 'a')
    }
    await expect.poll(async () => {
      await page.requestGC()
      return closed.evaluate(refs => new Set(refs.map(ref => ref.deref()).filter(Boolean)).size)
    }).toBeLessThan(4)
  })

  test('the page stays where a link in the modal has taken it', async ({ app, page }) => {
    await app.goto()
    await app.openByClick('a')
    await page.evaluate(() => scrollTo(0, 1500))
    await closeWithEsc(app, 'a')
    await app.expectFocus('open-a')
    expect(await page.evaluate(() => scrollY)).toBe(1500)
  })

  test('a button pressed only to scroll the page does not get the focus', async ({ app, page }) => {
    await app.goto()
    for (const event of ['pointerdown', 'pointercancel'])
      await page.locator('#page-button').dispatchEvent(event)
    await app.open('a')
    await app.expectFocus('content of a')
    await app.close('a')
    await app.expectFocus('body')
  })

  test('the options of the focus trap decide who gets the focus back', async ({ app, page }) => {
    await app.goto({ a: { focusTrap: { returnFocusOnDeactivate: false } }, b: { focusTrap: { setReturnFocus: '#page-input' } } })
    await app.openByClick('a')
    await closeWithEsc(app, 'a')
    expect(await app.focused()).toBe('body')

    await page.focus('#open-a')
    await app.open('b')
    await app.expectFocus('content of b')
    await closeWithEsc(app, 'b')
    expect(await app.focused()).toBe('page-input')
  })

  test('the options are given what opened the modal, also when its content had focused itself', async ({ app, page }) => {
    await app.goto({ content: { a: 'focus-on-mount' }, a: { focusTrap: { setReturnFocus: 'as given' } } })
    await page.click('#open-a')
    await app.expectEvent('a', 'opened')
    await app.expectFocus('a-input')
    await closeWithEsc(app, 'a')
    expect(await app.focused()).toBe('open-a')
  })

  test('a modal gives it back also when what its options are made of goes together with it', async ({ app, page }) => {
    await app.goto()
    await app.openByClick('a')
    await page.evaluate(() => {
      fixture.setProps('a', { class: 'gone' })
      fixture.mount('a', false)
    })
    await expect(app.root('a')).toHaveCount(0)
    await app.expectFocus('open-a')
  })

  test('who gets the focus back is decided when the modal closes', async ({ app }) => {
    await app.goto({ a: { focusTrap: { setReturnFocus: '#page-input' } } })
    await app.openByClick('a')
    await app.setProps('a', { focusTrap: { setReturnFocus: '#page-button' } })
    await closeWithEsc(app, 'a')
    expect(await app.focused()).toBe('page-button')
  })

  test('the functions in the options are those of the last render', async ({ app, page }) => {
    const report = (text: string) => page.evaluate((text) => {
      fixture.setProps('a', { focusTrap: { onDeactivate: () => document.title = text } })
    }, text)
    await app.goto()
    await report('first')
    await app.openByClick('a')
    await report('last')
    await closeWithEsc(app, 'a')
    expect(await page.title()).toBe('last')
  })

  test('a trap that started later than the modal does not take the focus from where the app puts it', async ({ app, page }) => {
    await app.goto({ a: { focusTrap: false, contentTransition: 'slow' } })
    await page.click('#open-a')
    await app.expectEvent('a', 'opened')
    await page.focus('#a-input')
    await app.setProps('a', { focusTrap: undefined })
    /** From the content over the button to the field: the trap goes round. */
    await page.press('#a-close', 'Tab')
    await app.expectFocus('content of a')
    await page.evaluate(() => {
      document.getElementById('open-a')!.remove()
      /** Its classes change next when it leaves. */
      new MutationObserver((_, observer) => {
        observer.disconnect()
        document.getElementById('page-input')!.focus()
      }).observe(document.querySelector('#a .vfm__content')!, { attributes: true })
    })
    await closeWithEsc(app, 'a')
    expect(await app.focused()).toBe('page-input')
  })

  test('a modal that leaves takes no focus any more, until it is opened again', async ({ app, page }) => {
    await app.goto({ a: { contentTransition: 'slowest' } })
    await app.openByClick('a')
    await page.keyboard.press('Escape')
    await app.expectFocus('open-a')
    await expect(app.root('a')).toHaveJSProperty('inert', true)
    await page.evaluate(() => document.getElementById('a-input')!.focus())
    expect(await app.focused()).toBe('open-a')
    await page.evaluate(() => fixture.setShow('a', true))
    await app.expectFocus('content of a')
    await page.focus('#a-input')
  })

  test('the app can move the focus once the modal has closed', async ({ app, page }) => {
    await app.goto()
    await page.evaluate(() => fixture.onEvent('a', 'closed', { focus: '#page-input' }))
    await app.openByClick('a')
    await closeWithEsc(app, 'a')
    expect(await app.focused()).toBe('page-input')
  })
})

test.describe('focus of modals on top of each other', () => {
  /** Only a trap leads from the content back to the last button, and from there on to the first stop. */
  async function expectTrapInA(app: App, first = 'content of a') {
    await app.page.focus('#a .vfm__content')
    for (const [key, where] of [['Shift+Tab', 'a-close'], ['Tab', first]]) {
      await app.page.keyboard.press(key)
      await app.expectFocus(where)
    }
  }

  test('closing the top one gives the focus back to its opener in the one below, which traps it again', async ({ app, page }) => {
    await app.goto()
    await app.openByClick('a')
    for (const [open, close] of [
      [() => page.click('#a-open-b'), () => page.click('#b-close')],
      [() => page.click('#a-open-b'), () => page.mouse.click(20, 680)],
      [() => page.press('#a-open-b', 'Enter'), () => page.press('#b-close', 'Enter')],
    ]) {
      await open()
      await app.expectFocus('content of b')
      await close()
      await expect(app.root('b')).toHaveCount(0)
      await app.expectFocus('a-open-b')
      await expectTrapInA(app)
    }
  })

  test('the focus goes back level by level when one is declared in the other', async ({ app, page }) => {
    await app.goto({ inside: 'b-in-a' })
    await app.openByClick('a', 'b')
    await page.keyboard.press('Escape')
    await app.expectFocus('a-open-b')
    await page.keyboard.press('Escape')
    await app.expectFocus('open-a')
  })

  test('the focus goes back level by level between modals opened from code', async ({ app, page }) => {
    await app.goto()
    await page.click('#open-h')
    await app.expectFocus('content of h')
    await page.locator('#h-input').evaluate(input => input.addEventListener('click', () => void fixture.handle('k').open()))
    await page.click('#h-input')
    await app.expectFocus('content of k')
    await page.keyboard.press('Escape')
    await app.expectFocus('h-input')
    await page.keyboard.press('Escape')
    await app.expectFocus('open-h')
  })

  test('focus that a script moves into the one below comes back to the top one', async ({ app, page }) => {
    await app.goto()
    await app.openByClick('a', 'b')
    await page.focus('#b-input')
    await page.focus('#a-input')
    await app.expectFocus('b-input')
  })

  test('closing the lowest one first leaves the focus in the top one, and later it skips the closed one', async ({ app, page }) => {
    await app.goto({ a: { contentTransition: 'slow' } })
    await app.openByClick('a', 'b', 'c')
    const zIndexes = () => page.evaluate(() => ['a', 'b', 'c'].map((name) => {
      const root = document.getElementById(name)
      return root?.checkVisibility() ? getComputedStyle(root).zIndex : undefined
    }))
    const lockCount = () => page.evaluate(() => fixture.lockCount('body'))
    await page.evaluate(() => void fixture.close('a'))
    expect(await zIndexes()).toEqual(['1000', '1002', '1004'])
    await expect.poll(zIndexes).toEqual([undefined, '1000', '1002'])
    expect(await lockCount()).toBe(2)
    await page.focus('#page-input')
    await app.expectFocus('content of c')

    await page.keyboard.press('Escape')
    await app.expectFocus('b-open-c')
    await page.keyboard.press('Escape')
    await app.expectFocus('open-a')
    await expect.poll(lockCount).toBe(0)
  })

  test('openers are right when the next modals open before the focus has moved in', async ({ app, page }) => {
    test.skip(!!app.platform.rendersLater, 'The next clicks can come before there is a modal to click on.')
    await app.goto()
    const { x, y, width, height } = (await page.locator('#open-a').boundingBox())!
    /** Where `a` and `b` both have the button for the next one. */
    const next = [445, 262] as const
    await Promise.all([page.mouse.click(x + width / 2, y + height / 2), page.mouse.click(...next), page.mouse.click(...next)])
    await app.expectFocus('content of c')
    for (const opener of ['b-open-c', 'a-open-b', 'open-a']) {
      await page.keyboard.press('Escape')
      await app.expectFocus(opener)
    }
  })

  test('focus that a script puts into the top one as soon as it is open stays there', async ({ app, page }) => {
    await app.goto()
    await app.openByClick('a')
    const focused = await page.evaluate(async () => {
      await fixture.handle('h').open()
      const input = document.querySelector<HTMLElement>('#h-input')!
      input.focus()
      const atOnce = document.activeElement === input
      await new Promise(resolve => setTimeout(resolve, 100))
      return [atOnce, document.activeElement === input]
    })
    expect(focused).toEqual([true, true])
  })

  for (const [name, what] of [['a', 'a modal'], ['d', 'a dialog']] as const) {
    test(`a field in ${what} keeps the focus that the app gives it as soon as that has rendered`, async ({ app, page, platform }) => {
      test.skip(platform === 'solid' || platform === 'web', 'An app cannot wait for that.')
      await app.goto({ content: { [name]: 'inputs' } })
      await page.evaluate(async (name) => {
        fixture.setShow(name, true)
        await fixture.rendered!()
        document.getElementById(`${name}-two`)!.focus()
      }, name)
      await app.expectEvent(name, 'opened')
      await app.expectFocus(`${name}-two`)
    })
  }

  test('one that closes before the focus has moved in leaves it where it was in the one below', async ({ app, page }) => {
    await app.goto({ a: { focusTrap: { initialFocus: '#a-input' } } })
    await page.click('#open-a')
    await app.expectFocus('a-input')
    await page.focus('#a-open-b')
    await page.evaluate(() => Promise.all([fixture.open('b'), fixture.close('b')]))
    await page.evaluate(() => new Promise<unknown>(resolve => requestAnimationFrame(() => {
      fixture.open('b')
      /** After it has rendered, and before the next frame. */
      setTimeout(() => resolve(fixture.close('b')))
    })))
    await expect(app.root('b')).toHaveCount(0)
    await app.expectFocus('a-open-b')
    await expectTrapInA(app, 'a-open-b')
  })

  test('one without a trap can be typed in on top of one with a trap', async ({ app, page }) => {
    await app.goto({ b: { focusTrap: false } })
    await app.openByClick('a')
    await page.click('#a-open-b')
    await app.expectEvent('b', 'opened')
    await page.click('#b-input')
    await page.keyboard.type('x')
    await expect(page.locator('#b-input')).toHaveValue(/x/)
    await page.keyboard.press('Escape')
    await expect(app.root('b')).toHaveCount(0)
    await app.expectEvent('a', 'opened')
    await expectTrapInA(app)
  })
})

test.describe('a focus trap of the app itself', () => {
  test('over a modal has the keyboard until it ends', async ({ app, page }) => {
    await app.goto()
    await app.openByClick('a')
    const trap = await page.evaluateHandle(() => fixture.trapFocus())
    await app.expectFocus('trap-one')
    for (const next of ['trap-two', 'trap-one']) {
      await page.keyboard.press('Tab')
      await app.expectFocus(next)
    }
    await trap.evaluate(trap => trap.deactivate())
    await app.expectFocus('content of a')
    await page.keyboard.press('Tab')
    await app.expectFocus('a-open-b')
  })

  test('under a modal waits until that has closed', async ({ app, page }) => {
    await app.goto()
    await page.evaluate(() => void fixture.trapFocus())
    await app.expectFocus('trap-one')
    await app.open('a')
    await app.expectFocus('content of a')
    await page.keyboard.press('Tab')
    await app.expectFocus('a-open-b')
    await page.keyboard.press('Escape')
    await app.expectEvent('a', 'closed')
    await app.expectFocus('trap-one')
    await page.keyboard.press('Tab')
    await app.expectFocus('trap-two')
  })
})
