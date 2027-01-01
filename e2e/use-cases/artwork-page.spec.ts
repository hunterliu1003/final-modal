import type { Page } from '@playwright/test'
import { expect, expectAccessible, settled, test, visitInFrame } from './support'

const work = (page: Page) => page.getByRole('dialog')
const link = (page: Page, name: string) => page.getByRole('link', { name })
const entries = (page: Page) => page.evaluate(() => history.length)
const place = (page: Page) => page.evaluate(() => scrollY)
/** A link that is pressed before the app has taken over loads a whole page, which knows nothing of the list. */
const visitList = (page: Page) => page.goto('', { waitUntil: 'networkidle' })

/** Only once it has the focus do keys reach the modal, and closing gives the focus back. */
async function arrived(page: Page, name: string) {
  await expect(page.getByRole('dialog', { name, exact: true })).toBeVisible()
  await expect(work(page).locator(':focus')).toHaveCount(1)
}

/** The title is the last to change: the router has arrived by then. */
async function left(page: Page) {
  await expect(work(page)).toHaveCount(0)
  await expect(page).toHaveURL('')
  await expect(page).toHaveTitle('The collection · Atrium')
}

/** Notes on the page when something starts to move in the modal. */
function noteMotion(page: Page) {
  return page.addInitScript(() => {
    for (const type of ['transitionrun', 'animationstart'])
      addEventListener(type, ({ target }) => (target as Element).closest('[role=dialog]') && document.documentElement.setAttribute('data-moved', ''))
  })
}

/** Safari once lined them up before it knew how high the pictures were, and laid them over the title of the page. */
test('hangs the works of a row on one line, below the name of the wing', { tag: '@desktop' }, async ({ page }) => {
  await page.goto('')
  const top = async (name: string, text = '') => (await link(page, name).getByText(text).first().boundingBox())!.y
  const wing = (await page.getByRole('heading', { name: 'East Wing' }).boundingBox())!
  expect((await link(page, 'Under the Wave').boundingBox())!.y).toBeGreaterThan(wing.y + wing.height)
  expect(await top('Under the Wave', 'Under the Wave')).toBeCloseTo(await top('Ejiri', 'Ejiri'), 0)
})

test('opens over the list, and Back and Forward close and open it', async ({ page }) => {
  await visitList(page)
  const wheatField = link(page, 'Wheat Field')
  /** Only its caption is to be seen, at the top of the window: the list must not even move to show all of it. */
  await wheatField.evaluate(element => scrollTo(0, scrollY + element.getBoundingClientRect().bottom - 90))
  const before = await place(page)
  await wheatField.getByText('Vincent van Gogh').click()
  await arrived(page, 'Wheat Field with Cypresses')
  await expect(page).toHaveURL('works/wheat-field-with-cypresses')
  await expect(page).toHaveTitle('Wheat Field with Cypresses, Vincent van Gogh · Atrium')

  /** The list has no work, but the modal has to leave with its own. */
  await work(page).evaluate(dialog => new MutationObserver(() => {
    if (dialog.isConnected && !dialog.querySelector('h2'))
      document.documentElement.dataset.emptied = ''
  }).observe(document.body, { childList: true, subtree: true }))
  await page.goBack()
  await left(page)
  await expect(page.locator('html')).not.toHaveAttribute('data-emptied')
  await expect(wheatField).toBeFocused()
  expect(await place(page)).toBe(before)

  await page.goForward()
  await arrived(page, 'Wheat Field with Cypresses')
  await expect(page).toHaveURL('works/wheat-field-with-cypresses')
  expect(await place(page)).toBe(before)
})

for (const [way, close] of Object.entries({
  'Esc': (page: Page) => page.keyboard.press('Escape'),
  'Close': (page: Page) => link(page, 'Close').click(),
  'a click outside': (page: Page) => page.mouse.click(8, 8),
})) {
  test(`${way} goes back to the list, and takes the place of a work that the visit started with`, async ({ page }) => {
    await visitList(page)
    await link(page, 'Ejiri').click()
    await arrived(page, 'Ejiri in Suruga Province')
    const opened = await entries(page)
    await close(page)
    await left(page)
    await page.goForward()
    await arrived(page, 'Ejiri in Suruga Province')
    expect(await entries(page)).toBe(opened)

    await page.goto('works/unicorn')
    await arrived(page, 'The Unicorn Rests in a Garden')
    const visited = await entries(page)
    await close(page)
    await left(page)
    expect(await entries(page)).toBe(visited)
    await expect(link(page, 'The Unicorn')).toBeFocused()
    await expect(link(page, 'The Unicorn')).toBeInViewport()
  })
}

test('previous and next take the place of the work, and the focus returns to the last one', { tag: '@desktop' }, async ({ page }) => {
  await visitList(page)
  await link(page, 'Under the Wave').press('Enter')
  await arrived(page, 'Under the Wave off Kanagawa')
  const opened = await entries(page)

  await link(page, 'Next: Ejiri in Suruga Province').press('Enter')
  await arrived(page, 'Ejiri in Suruga Province')
  /** The same link, with a new name. */
  await expect(link(page, 'Next: Sudden Shower')).toBeFocused()
  /** Back, on Windows. */
  await page.keyboard.press('Alt+ArrowLeft')
  await arrived(page, 'Ejiri in Suruga Province')
  await page.keyboard.press('ArrowLeft')
  await arrived(page, 'Under the Wave off Kanagawa')
  await page.keyboard.press('ArrowLeft')
  await arrived(page, 'Hippopotamus (“William”)')
  await expect(page.getByRole('status').filter({ hasText: '14 of 14' })).toBeVisible()
  await expect(page).toHaveURL('works/hippo')
  expect(await entries(page)).toBe(opened)

  await page.keyboard.press('Escape')
  await left(page)
  await expect(link(page, 'Hippopotamus')).toBeFocused()
  await expect(link(page, 'Hippopotamus')).toBeInViewport()
})

/** Slower than the modal is to leave. On a fast machine, the browser is back before the focus is. */
function goBackLate(page: Page) {
  return page.addInitScript(() => {
    const late = <Result>(go: () => Result) => new Promise<Result>(resolve => setTimeout(() => resolve(go()), 500))
    for (const name of ['back', 'go'] as const) {
      const method = History.prototype[name]
      History.prototype[name] = function (by?: number) {
        late(() => method.call(this, by))
      }
    }
    if (window.navigation) {
      const back = navigation.back.bind(navigation)
      navigation.back = () => {
        const result = late(back)
        return { committed: result.then(({ committed }) => committed!), finished: result.then(({ finished }) => finished!) }
      }
    }
  })
}

test('goes back once, to the last work, with a browser that takes its time', { tag: '@desktop' }, async ({ page }) => {
  await goBackLate(page)
  /** Where a second step back leads. */
  await page.goto('works/irises')
  await visitList(page)
  await link(page, 'Under the Wave').press('Enter')
  await arrived(page, 'Under the Wave off Kanagawa')
  await link(page, 'Previous: Hippopotamus').press('Enter')
  await arrived(page, 'Hippopotamus (“William”)')

  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(800)
  await left(page)
  await expect(link(page, 'Hippopotamus')).toBeFocused()
  await expect(link(page, 'Hippopotamus')).toBeInViewport()
  await page.goForward()
  await arrived(page, 'Hippopotamus (“William”)')
})

test('still opens works after one that was pressed before such a browser had gone back', { tag: '@desktop' }, async ({ page }) => {
  await goBackLate(page)
  await visitList(page)
  await link(page, 'Under the Wave').press('Enter')
  await arrived(page, 'Under the Wave off Kanagawa')
  await page.keyboard.press('Escape')
  await expect(work(page)).toHaveCount(0)
  await link(page, 'Ejiri').press('Enter')
  await page.waitForTimeout(800)
  /** Back has led to the list from there, or to the first work. */
  await page.keyboard.press('Escape')
  await left(page)
  await link(page, 'Wheat Field').press('Enter')
  await arrived(page, 'Wheat Field with Cypresses')
})

/** Some apps ask the server for a page, others load its script. */
function slowDown(page: Page) {
  return page.route('**', async (route) => {
    if (/fetch|script/.test(route.request().resourceType()))
      await page.waitForTimeout(1000)
    await route.continue()
  })
}

test('keeps the place of the list when the visitor goes back before the work has come', { tag: '@desktop' }, async ({ page }) => {
  await visitList(page)
  await link(page, 'Under the Wave').press('Enter')
  await arrived(page, 'Under the Wave off Kanagawa')
  await page.keyboard.press('Escape')
  await left(page)

  await slowDown(page)
  /** The first work is out of sight from here. */
  await link(page, 'Hippopotamus').focus()
  const before = await place(page)
  await link(page, 'Hippopotamus').press('Enter')
  await expect(page).toHaveURL('works/hippo')
  await page.goBack()
  await left(page)
  await settled(page)
  expect(await place(page)).toBe(before)
  await page.unrouteAll({ behavior: 'ignoreErrors' })
})

/** The browser may keep a place of the list for each of its entries, and Forward leads from one to the other. */
test('shows a work in the list that Forward has opened from elsewhere', { tag: '@desktop' }, async ({ page }) => {
  await visitList(page)
  await link(page, 'Under the Wave').press('Enter')
  await arrived(page, 'Under the Wave off Kanagawa')
  await page.keyboard.press('Escape')
  await left(page)
  await link(page, 'Hippopotamus').focus()
  await page.goForward()
  await arrived(page, 'Under the Wave off Kanagawa')
  await page.keyboard.press('Escape')
  await left(page)
  await settled(page)
  await expect(link(page, 'Under the Wave')).toBeFocused()
  await expect(link(page, 'Under the Wave')).toBeInViewport()
})

for (const reload of [false, true]) {
  for (const [name, title] of [['Ejiri', 'Ejiri in Suruga Province'], ['Under the Wave', 'Under the Wave off Kanagawa']] as const) {
    test(`opens ${name === 'Ejiri' ? 'the work again' : 'another work'} when the visitor is faster than the network${reload ? ', after a reload' : ''}`, { tag: '@desktop' }, async ({ page }) => {
      if (reload) {
        await visitList(page)
        await link(page, 'Ejiri').press('Enter')
        await arrived(page, 'Ejiri in Suruga Province')
      }
      await slowDown(page)
      await (reload ? page.reload() : page.goto('works/ejiri'))
      await arrived(page, 'Ejiri in Suruga Province')
      await page.keyboard.press('Escape')
      await expect(work(page)).toHaveCount(0)
      await link(page, name).press('Enter')
      await arrived(page, title)
      await page.keyboard.press('Escape')
      await left(page)
      await page.unrouteAll({ behavior: 'ignoreErrors' })
    })
  }
}

test('in a frame, Close shows the list, and the page around it stays as it is', async ({ page }) => {
  const frame = await visitInFrame(page, '')
  const hippo = frame.getByRole('link', { name: 'Hippopotamus' })
  await frame.getByRole('link', { name: 'Under the Wave' }).click()
  await frame.getByRole('link', { name: 'Previous: Hippopotamus' }).click()
  await page.evaluate(() => {
    /** As a link to a heading does. The two pages share one history. */
    location.hash = 'heading'
    /** Playwright may have scrolled to reach a link in the frame. */
    scrollTo(0, 0)
  })
  await frame.getByRole('link', { name: 'Close' }).click()
  await expect(frame.getByRole('dialog')).toHaveCount(0)
  await expect(hippo).toBeFocused()
  await expect(hippo).toBeInViewport()
  expect(await page.evaluate(() => [location.hash, scrollY])).toEqual(['#heading', 0])
  await hippo.click()
  await expect(frame.getByRole('dialog', { name: 'Hippopotamus' })).toBeVisible()
})

test('turns the page at once for people who prefer less motion', { tag: '@desktop' }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('works/great-wave')
  await arrived(page, 'Under the Wave off Kanagawa')
  await page.keyboard.press('ArrowRight')
  /** Even the shortest animation shows its first frame, and the picture was not to be seen in it. */
  await expect(page.getByRole('img', { name: 'Ejiri in Suruga Province' })).toHaveCSS('animation-name', 'none')
})

test('follows the browser in the middle of a transition', async ({ page }) => {
  await visitList(page)
  await link(page, 'Under the Wave').click()
  await page.waitForURL('works/great-wave')
  await page.goBack()
  await left(page)
  await page.evaluate(() => {
    history.forward()
    setTimeout(() => history.back(), 80)
    setTimeout(() => history.forward(), 160)
  })
  await page.waitForTimeout(600)
  await arrived(page, 'Under the Wave off Kanagawa')
  await expect(page).toHaveURL('works/great-wave')
  await page.keyboard.press('Escape')
  await left(page)
  await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden')
})

test('copies the link', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: async (text: string) => { document.documentElement.dataset.copied = text } },
  }))
  await page.goto('works/irises')
  await arrived(page, 'Irises')
  await page.getByRole('button', { name: 'Copy link' }).click()
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-copied', page.url())
  await link(page, 'Next: Still Life').click()
  await expect(page.getByRole('button', { name: 'Copy link' })).toBeVisible()
})

test('works by touch', { tag: '@phone' }, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 })
  await visitList(page)
  await link(page, 'Under the Wave').tap()
  await arrived(page, 'Under the Wave off Kanagawa')
  const picture = work(page).getByRole('img')
  await work(page).getByText('Size').scrollIntoViewIfNeeded()
  await expect(picture).not.toBeInViewport({ ratio: 1 })
  await link(page, 'Next: Ejiri in Suruga Province').tap()
  await arrived(page, 'Ejiri in Suruga Province')
  await expect(picture).toBeInViewport({ ratio: 1 })
  /** Above the sheet, where the list still shows. */
  await page.touchscreen.tap(195, 12)
  await left(page)
})

test('does not leave a second time after a swipe back', { tag: '@phone' }, async ({ page }) => {
  /** No test can swipe like that. The browser says so with both events. */
  await page.addInitScript(() => {
    const swipe = (event: Event) => Object.defineProperty(event, 'hasUAVisualTransition', { value: true })
    window.navigation?.addEventListener('navigate', event => event.navigationType === 'traverse' && swipe(event))
    addEventListener('popstate', swipe)
  })
  await noteMotion(page)
  await visitList(page)
  const html = page.locator('html')
  for (const work of ['Ejiri', 'Under the Wave']) {
    await link(page, work).tap()
    await expect(html).toHaveAttribute('data-moved')
    await html.evaluate(element => delete element.dataset.moved)
    await page.goBack()
    await left(page)
    await expect(html).not.toHaveAttribute('data-moved')
  }
})

test('comes open from the server, and stays as it is', async ({ page, request }) => {
  const html = await (await request.get('works/great-wave?from=a-letter')).text()
  expect(html).toMatch(/<title[^>]*>Under the Wave off Kanagawa, Katsushika Hokusai · Atrium<\/title>/)
  expect(html).toMatch(/<meta name="description" content="Three fishing boats/)
  expect(html).toMatch(/<link rel="canonical" href="https:\/\/[^"?]+\/works\/great-wave"/)
  expect(html).toMatch(/<meta property="og:image" content="https:\/\/[^"]+\/art\/great-wave-1400\.webp"/)
  expect(html).toMatch(/role="dialog"[\s\S]+Three fishing boats/)
  expect(html).toMatch(/<h1[\s\S]+href="[^"]*\/works\/hippo"/)

  await noteMotion(page)
  await page.goto('works/great-wave')
  await arrived(page, 'Under the Wave off Kanagawa')
  await expect(page.locator('html')).not.toHaveAttribute('data-moved')
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('html')).toHaveAttribute('data-moved')
})

test('leaves the focus where a visitor has put it before the script was there', { tag: '@desktop' }, async ({ page }) => {
  let arrive = () => {}
  const script = new Promise<void>(resolve => arrive = resolve)
  await page.route('**/*.js', route => script.then(() => route.continue()))
  await page.goto('works/ejiri', { waitUntil: 'commit' })
  await link(page, 'Next: Sudden Shower').focus()
  arrive()
  /** Now the page belongs to the script, and does not scroll behind the modal. */
  await expect(page.locator('body')).toHaveCSS('overflow', 'hidden')
  await settled(page)
  await expect(link(page, 'Next: Sudden Shower')).toBeFocused()
})

test('answers with 404 where no work hangs', async ({ context }) => {
  /** Not the page of the test, which takes the 404 in the console for a problem. */
  const page = await context.newPage()
  const response = await page.goto('works/nope', { waitUntil: 'networkidle' })
  expect(response?.status()).toBe(404)
  await expect(page.getByRole('heading', { name: 'Nothing hangs here' })).toBeVisible()
  await expectAccessible(page)
  const nothing = page.url()
  await link(page, 'Back to the collection').click()
  await expect(page.getByRole('heading', { name: 'The collection' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading', { name: 'Nothing hangs here' })).toBeVisible()
  expect(page.url()).toBe(nothing)
  await page.goForward()
  await expect(page.getByRole('heading', { name: 'The collection' })).toBeVisible()
})

test('is accessible, closed and open', async ({ page }) => {
  test.slow()
  await page.goto('')
  await expectAccessible(page)
  await page.goto('works/sudden-shower')
  await arrived(page, 'Sudden Shower over Shin-Ōhashi Bridge and Atake')
  await expectAccessible(page)
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('close, previous and next are links', async ({ context }) => {
    /** Not the page of the test either: Safari warns that a script it was to load early never ran. */
    const page = await context.newPage()
    await page.goto('works/ejiri')
    await expect(page.getByRole('dialog', { name: 'Ejiri in Suruga Province' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Copy link' })).toBeHidden()
    await link(page, 'Next: Sudden Shower').click()
    await expect(page.getByRole('dialog', { name: 'Sudden Shower' })).toBeVisible()
    await link(page, 'Previous: Ejiri').click()
    await expect(page.getByRole('dialog', { name: 'Ejiri in Suruga Province' })).toBeVisible()
    await link(page, 'Close').click()
    await expect(work(page)).toHaveCount(0)
    await expect(link(page, 'Ejiri')).toBeInViewport()
  })
})
