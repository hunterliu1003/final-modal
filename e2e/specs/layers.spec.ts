import type { Props } from '../shared/fixture'
import { expect, test } from '../support'

/** Opens at once, and takes long enough to leave for a test to look at it meanwhile. */
const LEAVES_SLOWLY = { name: 'slow', duration: { enter: 0, leave: 2000 } }

test.describe('overlays', () => {
  test('a covered modal keeps its overlay when it is one that persists', async ({ app }) => {
    await app.goto({ a: { overlayBehavior: 'persist' } })
    for (const name of ['a', 'b', 'c'] as const)
      await app.open(name)
    await expect(app.overlay('b')).toBeHidden()
    await expect(app.overlay('a')).toBeVisible()
    await expect(app.overlay('c')).toBeVisible()
  })

  test('the overlay below stays under a modal that has none, or one that persists', async ({ app }) => {
    await app.goto({ b: { hideOverlay: true }, c: { overlayBehavior: 'persist' } })
    for (const name of ['a', 'b', 'c'] as const)
      await app.open(name)
    await app.expectFocus('content of c')
    await expect(app.overlay('a')).toBeVisible()
    await expect(app.overlay('b')).toHaveCount(0)
    await expect(app.overlay('c')).toBeVisible()
  })

  test('the overlay below comes back as soon as the modal on top starts to leave', async ({ app, page }) => {
    await app.goto({ b: { contentTransition: LEAVES_SLOWLY, overlayTransition: LEAVES_SLOWLY } })
    await app.open('a')
    await app.open('b')
    await expect(app.overlay('a')).toBeHidden()
    await page.evaluate(() => fixture.setShow('b', false))
    await expect(app.overlay('a')).toBeVisible()
    await expect(app.overlay('b')).toBeVisible()
    await app.expectEvent('b', 'beforeClose')
  })

  test('a covered modal shows its overlay as soon as it is set to persist, and hides it when that is over', async ({ app }) => {
    await app.goto()
    await app.open('a')
    await app.open('b')
    await expect(app.overlay('a')).toBeHidden()
    await app.setProps('a', { overlayBehavior: 'persist' })
    await expect(app.overlay('a')).toBeVisible()
    await app.setProps('a', { overlayBehavior: 'auto' })
    await expect(app.overlay('a')).toBeHidden()
    await expect(app.overlay('b')).toBeVisible()
  })

  test('a native dialog takes a place in the stack, and leaves the overlays alone', async ({ app }) => {
    await app.goto()
    await app.open('a')
    await app.open('d')
    await expect(app.overlay('a')).toBeVisible()
    await app.open('b')
    await expect(app.root('b')).toHaveCSS('z-index', '1004')
    await expect(app.overlay('a')).toBeHidden()
    await app.close('b')
    await expect(app.overlay('a')).toBeVisible()
  })

  test('the overlay has a backdrop filter in every frame, which keeps the status bar of iOS in the color of the page', async ({ app, page }) => {
    await app.goto({ a: { contentTransition: 'vfm-slide-down', overlayTransition: 'vfm-fade' } })
    await page.evaluate(() => {
      const { filters } = Object.assign(window, { filters: [] as string[] })
      requestAnimationFrame(function sample() {
        const overlay = document.querySelector('#a > .vfm__overlay')
        if (overlay)
          filters.push(getComputedStyle(overlay).backdropFilter)
        requestAnimationFrame(sample)
      })
    })
    await app.open('a')
    await app.close('a')
    expect(await page.evaluate(() => [...new Set((window as any).filters)])).toEqual(['blur(0px)'])
  })

  test('a later cascade layer decides the color and the filter of the overlay', async ({ app }) => {
    await app.goto({ a: { overlayClass: 'overlay-blur' } })
    await app.open('a')
    await expect(app.overlay('a')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0.4)')
    await expect(app.overlay('a')).toHaveCSS('backdrop-filter', 'blur(4px)')
  })
})

test.describe('the root and its layers', () => {
  test('zIndexFn decides the z-index, and may leave it out', async ({ app }) => {
    await app.goto({ a: { zIndexFn: 'from-5000' }, b: { zIndexFn: 'none' }, c: { zIndexFn: 'from-5000' } })
    for (const [name, zIndex] of [['a', '5000'], ['b', 'auto'], ['c', '5002']] as const) {
      await app.open(name)
      await expect(app.root(name)).toHaveCSS('z-index', zIndex)
    }
  })

  test('attributes, classes and styles reach the element they are for, next to its own', async ({ app, page }) => {
    await app.goto({
      a: {
        attributes: { 'aria-label': 'Greeting', 'data-x': '1' },
        class: 'mine',
        style: { color: 'rgb(255, 0, 0)', zIndex: '5' },
        contentClass: 'my-content',
        contentStyle: { color: 'rgb(0, 255, 0)' },
        overlayClass: 'my-overlay',
        overlayStyle: { color: 'rgb(0, 0, 255)' },
        swipeToClose: 'down',
      },
    })
    await app.open('a')

    const root = page.getByRole('dialog', { name: 'Greeting' })
    await expect(root).toHaveId('a')
    await expect(root).toHaveAttribute('aria-modal', 'true')
    await expect(root).toHaveAttribute('data-x', '1')
    await expect(root).toContainClass('vfm mine')
    await expect(root).toHaveCSS('color', 'rgb(255, 0, 0)')
    /** Only zIndexFn decides this one. */
    await expect(root).toHaveCSS('z-index', '1000')

    await expect(app.content('a')).toContainClass('my-content')
    await expect(app.content('a')).toHaveCSS('color', 'rgb(0, 255, 0)')
    await expect(app.content('a')).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 0)')
    await expect(app.overlay('a')).toContainClass('my-overlay')
    await expect(app.overlay('a')).toHaveCSS('color', 'rgb(0, 0, 255)')
    await expect(app.overlay('a')).toHaveAttribute('aria-hidden', 'true')
  })

  test('a class that is written the way the elements around it have theirs is added as well', async ({ app }) => {
    test.skip(!app.platform.takesClass, 'There is only one way.')
    await app.goto({ a: { attributes: { class: 'mine' } } })
    await app.open('a')
    await expect(app.root('a')).toContainClass('vfm center mine')
  })

  test('the content keeps the size that `resize: both` gave it when its style changes, and when it closes', async ({ app }) => {
    test.skip(!!app.platform.inPlace, 'The page owns the content, and its style.')
    const contentStyle = { resize: 'both', overflow: 'hidden' }
    await app.goto({ a: { keepMounted: true, contentStyle } })
    await app.open('a')
    /** What a browser does once the grip is dragged. */
    await app.content('a').evaluate(content => Object.assign(content.style, { width: '300px', height: '250px' }))
    await app.setProps('a', { contentStyle: { ...contentStyle, color: 'rgb(0, 255, 0)' } })
    await expect(app.content('a')).toHaveCSS('color', 'rgb(0, 255, 0)')
    expect(await app.content('a').boundingBox()).toMatchObject({ width: 300, height: 250 })

    await app.close('a')
    await app.open('a')
    expect(await app.content('a').boundingBox()).toMatchObject({ width: 300, height: 250 })

    await app.setProps('a', { contentStyle: { ...contentStyle, width: '220px' } })
    await expect(app.content('a')).toHaveCSS('width', '220px')
  })

  test('a role of your own replaces the one of a dialog', async ({ app }) => {
    await app.goto({ a: { attributes: { 'role': 'alertdialog', 'aria-modal': 'false' } } })
    await app.open('a')
    await expect(app.root('a')).toHaveRole('alertdialog')
    await expect(app.root('a')).toHaveAttribute('aria-modal', 'false')
  })

  test('one that leaves the page usable does not hide it from assistive technology', async ({ app }) => {
    await app.goto({ a: { background: 'interactive', focusTrap: false } })
    await app.open('a')
    await expect(app.root('a')).toHaveRole('dialog')
    await expect(app.root('a')).not.toHaveAttribute('aria-modal')
  })
})

test.describe('props that change', () => {
  test('on an open modal they apply at once', async ({ app, page }) => {
    await app.goto()
    await app.open('a')
    await app.expectFocus('content of a')

    await app.setProps('a', { hideOverlay: true, zIndexFn: 'from-5000' })
    await expect(app.overlay('a')).toHaveCount(0)
    await expect(app.root('a')).toHaveCSS('z-index', '5000')
    await app.setProps('a', { hideOverlay: false })
    await expect(app.overlay('a')).toBeVisible()

    await app.setProps('a', { escToClose: false })
    await page.keyboard.press('Escape')
    await app.setProps('a', { background: 'interactive' })
    await page.click('#page-button')
    await expect(page.locator('#page-button')).toHaveAttribute('data-clicks', '1')
    expect(await app.log()).toEqual(['a:beforeOpen', 'a:opened'])
  })

  test('an open modal goes by its new id, and no longer by the old one', async ({ app, page }) => {
    await app.goto()
    await app.open('a')
    await app.setProps('a', { modalId: 'renamed' })
    expect(await page.evaluate(async () => ({
      opened: fixture.opened(),
      closedByOldId: await fixture.close('a'),
      closedByNewId: await fixture.close('renamed'),
    }))).toEqual({ opened: ['renamed'], closedByOldId: undefined, closedByNewId: 'closed' })
  })

  test('a focus trap that was off when the modal was created can be on for its next opening', async ({ app, page }) => {
    await app.goto({ a: { focusTrap: false } })
    await page.click('#page-input')
    await app.open('a')
    await app.close('a')
    await app.expectFocus('page-input')
    await app.setProps('a', { focusTrap: {} })
    await app.open('a')
    await app.expectFocus('content of a')
    await page.evaluate(() => document.getElementById('page-input')!.focus())
    await app.expectFocus('content of a')
  })
})

test('floating windows: the pressed one has the focus and Esc, without coming to the front', async ({ app, page }) => {
  const at = (left: string): Props => ({ background: 'interactive', focusTrap: false, contentStyle: { position: 'absolute', top: '400px', left } })
  await app.goto({ a: at('350px'), b: { ...at('650px'), lockScroll: false } })
  await app.open('a')
  await app.open('b')
  await page.click('#page-button')
  await expect(page.locator('#page-button')).toHaveAttribute('data-clicks', '1')
  await app.expectLocked()

  await page.mouse.click(450, 550)
  await app.expectFocus('content of a')
  expect(await page.evaluate(() => fixture.open('a'))).toBe('already-opened')
  await expect(app.root('a')).toHaveCSS('z-index', '1000')
  await expect(app.root('b')).toHaveCSS('z-index', '1002')
  await page.keyboard.press('Escape')
  await app.expectEvent('a', 'closed')
  await app.expectEvent('b', 'opened')
  await expect(app.root('b')).toHaveCSS('z-index', '1000')
  await app.expectLocked(false)
})
