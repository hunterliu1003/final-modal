import type { Locator, Page } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'
import { test as base, expect } from '@playwright/test'

export { expect }

export const test = base.extend({
  page: async ({ page }, use) => {
    const problems: string[] = []
    page.on('pageerror', error => problems.push(String(error)))
    page.on('console', message => ['error', 'warning'].includes(message.type()) && problems.push(message.text()))
    await use(page)
    expect(problems).toEqual([])
  },
})

export async function visit(page: Page, slug: string) {
  await page.goto(`?example=${slug}`, { waitUntil: 'networkidle' })
}

/** Opens an example as the docs show it: in a frame, here near the lower end of the window, in a page that scrolls. */
export async function visitInFrame(page: Page, path: string) {
  await page.route('**/around', route => route.fulfill({
    contentType: 'text/html',
    body: `<!doctype html><body style="margin: 0"><iframe src="./${path}" style="display: block; width: 100%; height: 27rem; margin: calc(100vh - 28rem) 0 100vh; border: 0"></iframe>`,
  }))
  await page.goto('around', { waitUntil: 'networkidle' })
  return page.frameLocator('iframe')
}

/** Waits until nothing moves any more, but for what never stops. */
export async function settled(page: Page) {
  await page.evaluate(async () => {
    let moving: Animation[]
    do {
      /** What a click sets in motion starts a frame or two later, and so does what takes the place of another motion. */
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      moving = document.getAnimations().filter(({ playState, effect }) => playState === 'running' && effect?.getComputedTiming().iterations !== Infinity)
      await Promise.allSettled(moving.map(animation => animation.finished))
      /** After a frame that took longer than a whole motion, WebKit calls it finished, and goes on showing its start. */
      document.getAnimations().filter(({ playState }) => playState === 'finished').forEach(animation => animation.finish())
    } while (moving.length)
  })
}

/** Waits until an element that a script moves has kept still for some frames. Time alone does not tell: a busy machine leaves frames out. */
export async function rest(element: Locator) {
  await element.evaluate(element => new Promise<void>((resolve) => {
    let last = ''
    let still = 0
    requestAnimationFrame(function next() {
      const { x, y } = element.getBoundingClientRect()
      still = last === `${x} ${y}` ? still + 1 : 0
      last = `${x} ${y}`
      if (still < 8)
        requestAnimationFrame(next)
      else
        resolve()
    })
  }))
}

interface Point {
  x: number
  y: number
}

async function pointOn(target: Locator | Point): Promise<Point> {
  if ('x' in target)
    return target
  const { x, y, width, height } = (await target.boundingBox())!
  return { x: x + width / 2, y: y + height / 2 }
}

/**
 * Puts a finger on a point, or on the middle of an element. Chromium takes it as input, with all that a browser does with it.
 * WebKit has no such input for tests: there the page gets the events, and loses the finger to scrolling unless it prevents that, or a `touch-action` does.
 */
export async function touch(page: Page, target: Locator | Point) {
  const start = await pointOn(target)
  const at = { ...start }
  const began = Date.now()
  let time = 0

  /** Chromium scrolls less far for a touch that comes before its time. */
  function pass(milliseconds: number) {
    time += milliseconds
    return page.waitForTimeout(Math.max(0, began + time - Date.now()))
  }

  async function webkit() {
    const target = await page.evaluateHandle(({ x, y }) => document.elementFromPoint(x, y)!, start)
    const scrolls = await target.evaluate((target) => {
      for (let element: Element | null = target; element; element = element.parentElement) {
        if (/none|zoom/.test(getComputedStyle(element).touchAction))
          return false
      }
      return true
    })
    let lost = false
    return async (type: 'Start' | 'Move' | 'End') => {
      lost = await target.evaluate((target, { type, x, y, time, scrolls, lost, still }) => {
        const init = { bubbles: true, cancelable: true }
        const send = (event: Event, properties = {}) => target.dispatchEvent(Object.assign(Object.defineProperty(event, 'timeStamp', { value: time }), properties))
        const point = (name: string) => send(new PointerEvent(name, { ...init, clientX: x, clientY: y, pointerId: 1, pointerType: 'touch', isPrimary: true, button: type === 'Move' ? -1 : 0, buttons: type === 'End' ? 0 : 1 }))
        const touches = type === 'End' ? [] : [{ identifier: 1, target, clientX: x, clientY: y }]
        if (!lost)
          point({ Start: 'pointerdown', Move: 'pointermove', End: 'pointerup' }[type])
        const free = send(new Event(`touch${type.toLowerCase()}`, init), { touches, targetTouches: touches })
        if (type === 'End' && still)
          send(new MouseEvent('click', { ...init, detail: 1 }))
        if (type !== 'Move' || !free || !scrolls || lost)
          return lost
        point('pointercancel')
        return true
      }, { type, ...at, time, scrolls, lost, still: at.x === start.x && at.y === start.y })
    }
  }

  async function chromium() {
    const client = await page.context().newCDPSession(page)
    return (type: 'Start' | 'Move' | 'End') => client.send('Input.dispatchTouchEvent', { type: `touch${type}`, touchPoints: type === 'End' ? [] : [at], timestamp: (began + time) / 1000 })
  }

  const send = await (page.context().browser()!.browserType().name() === 'chromium' ? chromium : webkit)()
  await send('Start')
  return {
    at,
    /** Moves on by so much, at an even speed, in pixels per millisecond. */
    async move(x: number, y: number, speed = 1) {
      const steps = Math.ceil(Math.hypot(x, y) / speed / 16)
      for (let i = 0; i < steps; i++) {
        at.x += x / steps
        at.y += y / steps
        await pass(16)
        await send('Move')
      }
      /** The page hears of a touch with its next frame. This waits for one, also while a test has stopped the clock of the page. */
      await (await page.$('html'))!.waitForElementState('stable')
    },
    /** Lets go, by default after it has stopped. */
    async up({ moving = false } = {}) {
      await pass(moving ? 1 : 200)
      await send('End')
    },
  }
}

/** Presses the mouse on a point, or on the middle of an element. */
export async function press(page: Page, target: Locator | Point) {
  const at = { ...await pointOn(target) }
  await page.mouse.move(at.x, at.y)
  await page.mouse.down()
  return {
    at,
    async move(x: number, y: number) {
      at.x += x
      at.y += y
      await page.mouse.move(at.x, at.y, { steps: 4 })
    },
    async up({ moving = false } = {}) {
      if (!moving)
        await page.waitForTimeout(120)
      await page.mouse.up()
    },
  }
}

/** Without a theme, the page has the one of the system. */
function setTheme(page: Page, theme: string | undefined) {
  return page.evaluate((theme) => {
    if (theme)
      document.documentElement.dataset.theme = theme
    else
      delete document.documentElement.dataset.theme
  }, theme)
}

/** Runs axe on the page as it is now, or on a part of it, in both themes. */
export async function expectAccessible(page: Page, part = 'body') {
  const theme = await page.evaluate(() => document.documentElement.dataset.theme)
  for (const next of ['light', 'dark']) {
    await setTheme(page, next)
    await settled(page)
    const { violations } = await new AxeBuilder({ page }).include(part).analyze()
    expect(violations.map(({ id, nodes }) => `${next}: ${id} ${nodes.map(node => `${node.target} ${node.any[0]?.message ?? ''}`).join(' | ')}`)).toEqual([])
  }
  await setTheme(page, theme)
}
