import type { Locator, Page } from '@playwright/test'
import type { AppName, Platform, PlatformName } from './platforms'
import type { Config, Platform as Manager, Name, Props, Sample } from './shared/fixture'
import { test as base, expect } from '@playwright/test'
import { PLATFORMS } from './platforms'

export { expect }

/** `window.fixture`, see `connect()` in shared/fixture.ts. */
interface WindowFixture extends Omit<Manager, 'handles' | 'opened'> {
  /** The ids of the modals that `openModals()` gives. */
  opened: () => (PropertyKey | undefined)[]
  openModals: Manager['opened']
  log: string[]
  samples: Sample[]
  hookCalls: string[]
  reactionResults: string[]
  statuses: (name: Name) => string[]
  handle: (name: 'h' | 'k') => Manager['handles']['h']
  setShow: (name: Name, value: boolean) => void
  getShow: (name: Name) => boolean
  setProps: (name: Name, patch: Props) => void
  stopNext: (name: Name, change: 'open' | 'close', late?: boolean) => void
  onEvent: (name: Name, event: string, reaction?: { open?: Name, close?: Name, focus?: string, once?: boolean }) => void
  mount: (name: Name | 'page', value: boolean) => void
  hide: (hidden: boolean) => void
  mountContainer: (index: 0 | 1, value: boolean) => void
  trapFocus: () => { deactivate: () => void }
  lockCount: (selector: string) => number
}

declare global {
  interface Window {
    fixture: WindowFixture
  }
  /** The one of the page, inside `page.evaluate()`. */
  const fixture: WindowFixture
}

/** The page of the fixture app, with what most tests ask of it. */
export class App {
  /** What the page reported that a test did not expect: `allow()` those it does. */
  readonly problems: string[] = []
  private readonly allowed: RegExp[] = []
  private config: Config = {}

  constructor(readonly page: Page, readonly platform: Platform) {
    page.on('pageerror', error => this.problems.push(String(error)))
    page.on('console', (message) => {
      if (['error', 'warning'].includes(message.type()))
        this.problems.push(message.text())
    })
  }

  async goto(config: Config = {}, path: '/' | '/ssr' = '/') {
    this.config = config
    await this.page.goto(`${path}?config=${encodeURIComponent(JSON.stringify(config))}`)
    await this.page.waitForFunction(() => 'fixture' in window)
  }

  allow(pattern: RegExp) {
    this.allowed.push(pattern)
  }

  get unexpected() {
    return this.problems.filter(problem => !this.allowed.some(pattern => pattern.test(problem)))
  }

  /** Where the page owns a modal, one that is closed counts as gone, unless the test asks to keep it. */
  root(name: Name): Locator {
    const staysThere = this.platform.inPlace && ['a', 'b', 'c'].includes(name) && !this.config[name]?.keepMounted
    return this.page.locator(staysThere ? `#${name}:visible` : `#${name}`)
  }

  /** An open modal where it belongs: at the end of the body, or where the page has written it. */
  inPlace(name: 'a' | 'b' | 'c'): Locator {
    return this.page.locator(this.platform.inPlace ? `main > #${name}` : `body > #${name}`)
  }

  /** The root of a modal that stays where it is declared. */
  rootIn(parent: string, name: Name) {
    return this.page.locator(`${parent} ${this.platform.keepsHosts ? '' : '>'} #${name}`)
  }

  content(name: Name) {
    return this.root(name).locator('> .vfm__content')
  }

  overlay(name: Name) {
    return this.root(name).locator('> .vfm__overlay')
  }

  /** Opens it with the state its owner holds, and waits until it has opened. */
  async open(name: Name) {
    await this.page.evaluate(name => fixture.setShow(name, true), name)
    await this.expectEvent(name, 'opened')
  }

  /** Opens modals from each other with the button of each, `a` with the one of the page, and waits until it has the focus. */
  async openByClick(...names: ('a' | 'b' | 'c')[]) {
    for (const name of names) {
      await this.page.click({ a: '#open-a', b: '#a-open-b', c: '#b-open-c' }[name])
      await this.expectEvent(name, 'opened')
      await this.expectFocus(`content of ${name}`)
    }
  }

  async close(name: Name) {
    await this.page.evaluate(name => fixture.setShow(name, false), name)
    await this.expectEvent(name, 'closed')
  }

  /** Comes back once it has rendered: Angular does that in a task of its own. */
  async setProps(name: Name, patch: Props) {
    await this.page.evaluate(([name, patch]) => {
      fixture.setProps(name, patch)
      return new Promise<void>(resolve => setTimeout(resolve))
    }, [name, patch] as const)
  }

  log() {
    return this.page.evaluate(() => fixture.log)
  }

  clearLog() {
    return this.page.evaluate(() => void fixture.log.splice(0))
  }

  async expectLog(log: string[]) {
    await expect.poll(() => this.log()).toEqual(log)
  }

  /** The last thing that happened to a modal, but for the native `close` of a dialog, which has no fixed place among its events. */
  async expectEvent(name: Name, event: string) {
    await expect.poll(async () => (await this.log()).findLast(entry => entry.startsWith(`${name}:`) && !entry.startsWith(`${name}:close(`))).toBe(`${name}:${event}`)
  }

  /** The id of what has the focus, `content of a` for the content of a modal, or the name of the element. */
  focused() {
    return this.page.evaluate(() => {
      const element = document.activeElement!
      return element.id || (element.matches('.vfm__content') ? `content of ${element.parentElement!.id}` : element.localName)
    })
  }

  async expectFocus(where: string) {
    await expect.poll(() => this.focused()).toBe(where)
  }

  /** Of the dialogs, which are all in the middle of the window. */
  async expectOnTop(name: 'd' | 'e') {
    await expect.poll(() => this.page.evaluate(() => document.elementFromPoint(500, 350)!.closest('dialog')?.id)).toBe(name)
  }

  async expectLocked(locked = true) {
    await expect.poll(() => this.page.evaluate(() => document.body.style.overflowY)).toBe(locked ? 'hidden' : '')
  }
}

/** Sends the events of one finger to an element, and tells which of them the page prevented. Playwright has no real touches but a tap. */
export function touch(target: Locator, ...steps: ['touchstart' | 'touchmove' | 'touchend', x: number, y: number][]) {
  return target.evaluate((element, steps) => steps.map(([type, clientX, clientY]) => {
    const finger = { identifier: 0, target: element, clientX, clientY }
    const touches = type === 'touchend' ? [] : [finger]
    const event = new Event(type, { bubbles: true, cancelable: true, composed: true })
    element.dispatchEvent(Object.assign(event, { touches, targetTouches: touches, changedTouches: [finger] }))
    return event.defaultPrevented
  }), steps)
}

export const test = base.extend<{ platformName: PlatformName, platform: AppName, app: App }>({
  platformName: ['vue', { option: true }],
  /** Without the version. */
  platform: ({ platformName }, use) => use(PLATFORMS[platformName].app),
  app: async ({ page, platformName }, use) => {
    const app = new App(page, PLATFORMS[platformName])
    await use(app)
    expect(app.unexpected).toEqual([])
  },
})
