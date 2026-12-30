import { expect, test } from '../support'

const CLOSED_BY_USER = ['a:beforeClose', 'a:update:false', 'a:closed']

/** Not in the DOM types of TypeScript 6. */
declare class CloseWatcher {
  onclose: () => void
}

test.describe('Esc', () => {
  test('Esc closes the modal that has the focus, once', async ({ app, page }) => {
    await app.goto({ a: { contentTransition: 'slow' } })
    await app.open('a')
    await app.expectFocus('content of a')
    await app.clearLog()
    await page.keyboard.press('Escape')
    await page.keyboard.press('Escape')
    await expect(app.root('a')).toHaveCount(0)
    expect(await app.log()).toEqual(CLOSED_BY_USER)
  })

  test('the page gets the Esc that closes a modal too, and nothing has prevented it', async ({ app, page }) => {
    await app.goto()
    await app.openByClick('a')
    await page.evaluate(() => document.addEventListener('keydown', event => Object.assign(window, { seen: event })))
    await page.keyboard.press('Escape')
    await app.expectEvent('a', 'closed')
    expect(await page.evaluate(() => {
      const { key, defaultPrevented } = (window as unknown as { seen: KeyboardEvent }).seen
      return { key, defaultPrevented }
    })).toEqual({ key: 'Escape', defaultPrevented: false })
  })

  test('Esc that drops a word of an input method does not close the modal', async ({ app, page }) => {
    await app.goto()
    await app.openByClick('a')
    await app.clearLog()
    /** Safari sends it when the composition is over, and then only its code tells. */
    for (const init of [{ isComposing: true }, { keyCode: 229 }])
      await page.locator('#a-input').dispatchEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, ...init })
    expect(await app.log()).toEqual([])
    await page.press('#a-input', 'Escape')
    await app.expectLog(CLOSED_BY_USER)
  })

  test('Esc does nothing while the focus is outside the modal', async ({ app, page }) => {
    await app.goto({ a: { focusTrap: false } })
    await page.focus('#page-input')
    await app.open('a')
    await app.clearLog()
    await page.keyboard.press('Escape')
    expect(await app.log()).toEqual([])
    await page.press('#a-input', 'Escape')
    await app.expectLog(CLOSED_BY_USER)
  })

  test('escToClose: false keeps the modal open, the focus in it, and the one below open', async ({ app, page }) => {
    await app.goto({ b: { escToClose: false }, content: { b: 'inputs' } })
    await app.openByClick('a', 'b')
    await app.clearLog()
    await page.keyboard.press('Escape')
    for (const where of ['b-one', 'b-two', 'content of b']) {
      await page.keyboard.press('Tab')
      await app.expectFocus(where)
    }
    expect(await app.log()).toEqual([])
  })

  test('escapeDeactivates gives the keyboard back to the page while the modal stays open', async ({ app, page }) => {
    await app.goto({ a: { escToClose: false, focusTrap: { escapeDeactivates: true } } })
    await app.openByClick('a')
    await app.clearLog()
    await page.keyboard.press('Escape')
    await app.expectFocus('open-a')
    await page.focus('#page-input')
    expect(await app.focused()).toBe('page-input')
    expect(await app.log()).toEqual([])
    await expect(app.content('a')).toBeVisible()
  })

  test('content that stops the Esc event keeps the modal open', async ({ app, page }) => {
    await app.goto({ content: { a: 'stops-esc' } })
    await app.openByClick('a')
    await app.clearLog()
    await page.press('#a-input', 'Escape')
    expect(await app.log()).toEqual([])
    await page.press('#a-close', 'Escape')
    await app.expectLog(CLOSED_BY_USER)
  })

  test('content that only prevents the default of Esc does not keep the modal open', async ({ app, page }) => {
    await app.goto({ content: { a: 'prevents-esc' } })
    await app.openByClick('a')
    await app.clearLog()
    await page.press('#a-input', 'Escape')
    await app.expectLog(CLOSED_BY_USER)
  })

  for (const how of ['prevents the default', 'only closes the popup', 'does not call it a popup', 'has it in a shadow root', 'leaves the key to the browser']) {
    test(`Esc closes a popup in the content first, when its library ${how}`, async ({ app, page }) => {
      await app.goto()
      await app.openByClick('a')
      /** Some listen on window, and that later than the modal, which was there before. */
      await page.evaluate((how) => {
        const select = document.createElement('button')
        select.id = 'select'
        /** As in Bootstrap. */
        if (how !== 'does not call it a popup')
          select.ariaHasPopup = 'listbox'
        select.ariaExpanded = 'true'
        const element = document.createElement('div')
        document.querySelector('#a .vfm__content')!.append(element)
        const parent = how === 'has it in a shadow root' ? element.attachShadow({ mode: 'open' }) : element
        parent.append(select)
        if (how === 'leaves the key to the browser') {
          new CloseWatcher().onclose = () => select.ariaExpanded = 'false'
          return
        }
        window.addEventListener('keydown', (event) => {
          if (event.key !== 'Escape' || select.ariaExpanded === 'false')
            return
          if (how === 'prevents the default')
            event.preventDefault()
          select.ariaExpanded = 'false'
        })
      }, how)
      await app.clearLog()
      await page.press('#select', 'Escape')
      await expect(page.locator('#select')).toHaveAttribute('aria-expanded', 'false')
      expect(await app.log()).toEqual([])
      await page.keyboard.press('Escape')
      await app.expectLog(CLOSED_BY_USER)
    })
  }

  test('Esc closes the modal although a popup in the content stays open', async ({ app, page }) => {
    await app.goto()
    await app.openByClick('a')
    await page.evaluate(() => {
      const button = document.querySelector<HTMLElement>('#a-close')!
      button.ariaHasPopup = 'menu'
      button.ariaExpanded = 'true'
    })
    await app.clearLog()
    await page.press('#a-close', 'Escape')
    await app.expectLog(CLOSED_BY_USER)
  })

  test('an open section in the content does not keep an Esc from closing the modal, prevented or not', async ({ app, page }) => {
    await app.goto()
    await app.openByClick('a')
    await page.evaluate(() => {
      document.querySelector<HTMLElement>('#a-close')!.ariaExpanded = 'true'
      window.addEventListener('keydown', event => event.preventDefault(), { once: true })
    })
    await app.clearLog()
    await page.press('#a-close', 'Escape')
    await app.expectLog(CLOSED_BY_USER)
  })

  test('one Esc closes only the inner one of two modals rendered in each other', async ({ app, page }) => {
    await app.goto({ inside: 'b-in-a', b: { appendTo: false } })
    await app.openByClick('a', 'b')
    await page.keyboard.press('Escape')
    await app.expectEvent('b', 'closed')
    await app.expectEvent('a', 'opened')
    await app.expectFocus('a-open-b')
  })

  test('holding Esc down closes only the top modal', async ({ app, page }) => {
    await app.goto()
    await app.openByClick('a', 'b')
    await page.keyboard.down('Escape')
    await app.expectEvent('b', 'closed')
    await app.expectFocus('a-open-b')
    await app.clearLog()
    /** Down again without an up in between is how a held key repeats. */
    await page.keyboard.down('Escape')
    expect(await app.log()).toEqual([])
    await page.keyboard.up('Escape')
    await page.keyboard.press('Escape')
    await app.expectLog(CLOSED_BY_USER)
  })

  test('Esc closes a modal in a closed shadow root, and only the topmost one', async ({ app, page }) => {
    await app.goto({ b: { appendTo: 'closed shadow root' } })
    await app.openByClick('a')
    await app.open('b')
    /** All that the page can see of it. */
    await app.expectFocus('div')
    await page.keyboard.press('Escape')
    await app.expectEvent('b', 'closed')
    await app.expectFocus('content of a')
    await app.expectEvent('a', 'opened')
  })

  test('Tab goes round in a closed shadow root as well', async ({ app, page }) => {
    await app.goto({ b: { appendTo: 'closed shadow root' }, content: { b: 'form' } })
    await app.open('b')
    await app.expectFocus('div')
    /** From the content over the field to the button that closes it. */
    for (const key of ['Tab', 'Tab', 'Enter'])
      await page.keyboard.press(key)
    await app.expectEvent('b', 'closed')
  })

  test('Esc right after a modal opened closes that one, and not the one below that still has the focus', async ({ app, page }) => {
    await app.goto()
    await app.openByClick('a')
    await page.evaluate(() => new Promise<void>((resolve) => {
      /** As soon as it has rendered: the focus only moves in a frame later. Keys wait while a page is busy. */
      new MutationObserver((_, observer) => {
        if (!document.getElementById('b')?.checkVisibility())
          return
        observer.disconnect()
        document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
        resolve()
      }).observe(document.body, { subtree: true, childList: true, attributes: true })
      fixture.open('b')
    }))
    await app.expectEvent('b', 'closed')
    await app.expectEvent('a', 'opened')
  })

  test('Esc closes a modal at any moment until the focus has moved in', async ({ app, page }) => {
    /** That takes a frame and a few timers. On a busy page, a key can come between any two of them. */
    for (const timers of [0, 1, 2]) {
      await app.goto()
      await page.focus('#open-a')
      await page.evaluate((timers) => {
        function press(timers: number) {
          if (timers > 0)
            setTimeout(press, 0, timers - 1)
          else
            document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
        }
        new MutationObserver((_, observer) => {
          if (!document.getElementById('a')?.checkVisibility())
            return
          observer.disconnect()
          requestAnimationFrame(() => press(timers))
        }).observe(document.body, { subtree: true, childList: true, attributes: true })
        fixture.open('a')
      }, timers)
      await app.expectEvent('a', 'closed')
    }
  })

  test('Esc does not close a modal covered by one without a trap', async ({ app, page }) => {
    await app.goto({ b: { focusTrap: false } })
    await app.openByClick('a')
    await page.press('#a-open-b', 'Enter')
    await app.expectEvent('b', 'opened')
    expect(await app.focused()).toBe('a-open-b')
    await app.clearLog()
    await page.keyboard.press('Escape')
    expect(await app.log()).toEqual([])
  })
})
