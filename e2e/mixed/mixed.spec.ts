import type { Page } from '@playwright/test'
import { test as base, expect } from '@playwright/test'
import { FRAMEWORKS } from './island'

/** Of the page next to its scrollbar, without the margins of its body. */
const WIDTH = 1000 - 15 - 16

const test = base.extend<{ mixed: Mixed }>({
  async mixed({ page }, use) {
    const complaints: string[] = []
    page.on('pageerror', error => complaints.push(String(error)))
    page.on('console', message => ['error', 'warning'].includes(message.type()) && complaints.push(message.text()))
    await page.goto('/')
    await use(new Mixed(page))
    expect(complaints).toEqual([])
  },
})

class Mixed {
  constructor(private readonly page: Page) {}

  /** What opens `name` in the modal or dialog called `where`, or on the page. The first one: a modal on top of a dialog is in there as well. */
  opener(name: string, where?: string) {
    return this.page.locator(where ? `[aria-label="${where}"]` : 'nav').getByRole('button', { name, exact: true }).first()
  }

  /** Each one from the one before. */
  async open(...names: string[]) {
    for (const [index, name] of names.entries()) {
      await this.opener(name, names[index - 1]).click()
      await this.expectOpen(names.slice(0, index + 1))
    }
  }

  /** The last one has the pointer, the focus and the only overlay. Native dialogs alone do not lock the page, which never changes its width. */
  async expectOpen(names: string[]) {
    const last = names.at(-1)!
    const isDialog = (name: string) => name.endsWith('-dialog')
    await expect.poll(() => this.page.evaluate(() => {
      const nameOf = (element: Element | null) => element?.closest('[aria-label]')?.getAttribute('aria-label')
      const overlays = [...document.querySelectorAll('[aria-label]')]
        .filter(root => (root.querySelector(':scope > .vfm__overlay') ?? root.shadowRoot?.querySelector('[part~="overlay"]'))?.checkVisibility())
      return {
        pointer: nameOf(document.elementFromPoint(500, 350)),
        focus: nameOf(document.activeElement),
        overlays: overlays.map(nameOf),
        locked: document.body.style.overflowY === 'hidden',
        width: document.querySelector('nav')!.getBoundingClientRect().width,
      }
    }), names.join(' > ')).toEqual({
      pointer: last,
      focus: last,
      overlays: isDialog(last) ? expect.any(Array) : [last],
      locked: !names.every(isDialog),
      width: WIDTH,
    })
  }

  async expectClosed() {
    await expect.poll(() => this.page.evaluate(() => document.body.style.cssText)).toBe('')
  }
}

for (const [what, names] of Object.entries({
  'modals': FRAMEWORKS,
  'modals in the other direction': [...FRAMEWORKS].reverse(),
  'modals and native dialogs by turns': FRAMEWORKS.map((framework, index) => index % 2 ? `${framework}-dialog` : framework),
  'native dialogs and modals by turns': FRAMEWORKS.map((framework, index) => index % 2 ? framework : `${framework}-dialog`),
})) {
  test(`${what} stack across all frameworks, and close one at a time`, async ({ mixed, page }) => {
    await mixed.open(...names)
    for (const [index, name] of [...names.entries()].reverse()) {
      await mixed.expectOpen(names.slice(0, index + 1))
      await page.keyboard.press('Escape')
      await expect(mixed.opener(name, names[index - 1])).toBeFocused()
    }
    await mixed.expectClosed()
  })
}

test('a click outside closes only the one on top, whatever framework it is of', async ({ mixed, page }) => {
  await mixed.open(...FRAMEWORKS)
  for (const index of [...FRAMEWORKS.keys()].reverse()) {
    await mixed.expectOpen(FRAMEWORKS.slice(0, index + 1))
    await page.mouse.click(5, 5)
  }
  await mixed.expectClosed()
  await expect(mixed.opener(FRAMEWORKS[0])).toBeFocused()
})

for (const framework of FRAMEWORKS) {
  test(`closing all modals of ${framework} leaves those of the others`, async ({ mixed, page }) => {
    const [below, above] = FRAMEWORKS.filter(name => name !== framework)
    await mixed.open(framework, below, `${framework}-dialog`, above)
    await page.evaluate(framework => dispatchEvent(new CustomEvent('ask', { detail: `close all of ${framework}` })), framework)
    await expect(page.locator(`[aria-label^="${framework}"]:visible`)).toHaveCount(0)
    await mixed.expectOpen([below, above])
    await page.keyboard.press('Escape')
    /** What opened it went with the dialog, so it is the turn of what opened that. */
    await expect(mixed.opener(`${framework}-dialog`, below)).toBeFocused()
    await mixed.expectOpen([below])
    await page.keyboard.press('Escape')
    await mixed.expectClosed()
    await expect(mixed.opener(framework)).toBeFocused()
  })
}
