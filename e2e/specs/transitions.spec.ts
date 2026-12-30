import type { Page } from '@playwright/test'
import type { Name } from '../shared/fixture'
import { expect, test } from '../support'

/** How long the last opening and the last closing of each took, from the before event to the after event. */
function timesOf(page: Page, ...names: Name[]) {
  return page.evaluate(names => names.flatMap((name) => {
    const at = (event: string) => fixture.samples.findLast(sample => sample.event === `${name}:${event}`)!.at
    return [at('opened') - at('beforeOpen'), at('closed') - at('beforeClose')]
  }), names)
}

/** The pairs of transition classes that an element goes through, as a list in the page that goes on growing. */
function recordClasses(page: Page, selector: string) {
  return page.evaluateHandle((selector) => {
    const pairs: string[] = []
    new MutationObserver((records) => {
      const values = records.filter(({ target }) => (target as Element).matches(selector)).map(record => record.oldValue)
      for (const value of [...values, document.querySelector(selector)?.className]) {
        const pair = value?.split(' ').filter(name => /-(?:enter|leave)-/.test(name)).sort()
        if (pair?.length === 2 && pair.join(' ') !== pairs.at(-1))
          pairs.push(pair.join(' '))
      }
    }).observe(document, { subtree: true, childList: true, attributeFilter: ['class'], attributeOldValue: true })
    return pairs
  }, selector)
}

function pairsOf(name: string, phase: 'enter' | 'leave') {
  return ['from', 'to'].map(step => `${name}-${phase}-active ${name}-${phase}-${step}`)
}

test.describe('transitions', () => {
  test('the content and the overlay each go through the classes of their own', async ({ app, page }) => {
    await app.goto({ a: { contentTransition: 'slow', overlayTransition: 'vfm-fade' } })
    const content = await recordClasses(page, '#a > .vfm__content')
    const overlay = await recordClasses(page, '#a > .vfm__overlay')
    await app.open('a')
    for (const layer of [app.content('a'), app.overlay('a')])
      await expect(layer).not.toHaveClass(/-enter-/)
    await app.close('a')
    expect(await content.jsonValue()).toEqual([...pairsOf('slow', 'enter'), ...pairsOf('slow', 'leave')])
    expect(await overlay.jsonValue()).toEqual([...pairsOf('vfm-fade', 'enter'), ...pairsOf('vfm-fade', 'leave')])
  })

  test('closed while it enters and opened again while it leaves, the same modal goes on from where it is', async ({ app, page }) => {
    await app.goto({ a: { contentTransition: 'slow' } })
    const classes = await recordClasses(page, '#a > .vfm__content')
    const { starts, results, same } = await page.evaluate(async () => {
      const starts: number[] = []
      /** Resolves once the opacity has begun to change, with the transition that does it. */
      const begun = (phase: 'enter' | 'leave') => new Promise<Animation>((resolve) => {
        new MutationObserver((_, observer) => {
          const [transition] = document.querySelector(`#a > .slow-${phase}-to`)?.getAnimations() ?? []
          if (!transition)
            return
          observer.disconnect()
          starts.push(Number((transition.effect as KeyframeEffect).getKeyframes()[0].opacity))
          resolve(transition)
        }).observe(document, { subtree: true, attributeFilter: ['class'] })
      })
      /** Until another one takes over, so that no late frame can end it first. */
      const holdHalfWay = (transition: Animation) => Object.assign(transition, { currentTime: 200, playbackRate: 0 })

      const opening = fixture.open('a')
      holdHalfWay(await begun('enter'))
      const input = document.querySelector('#a-input')
      const closing = fixture.close('a')
      holdHalfWay(await begun('leave'))
      const openingAgain = fixture.open('a')
      await begun('enter')
      return { starts, results: await Promise.all([opening, closing, openingAgain]), same: input === document.querySelector('#a-input') }
    })
    const [enter, leave, enterAgain] = starts
    expect(enter).toBe(0)
    expect(leave).toBeGreaterThan(0)
    expect(leave).toBeLessThan(1)
    expect(enterAgain).toBeGreaterThan(0)
    expect(enterAgain).toBeLessThan(leave)
    expect(await classes.jsonValue()).toEqual([...pairsOf('slow', 'enter'), ...pairsOf('slow', 'leave'), ...pairsOf('slow', 'enter')])
    expect(results).toEqual(['toggled-again', 'toggled-again', 'opened'])
    expect(await app.log()).not.toContain('a:closed')
    expect(same).toBe(true)
    await app.expectFocus('content of a')
  })

  for (const keepMounted of [false, 'visibility'] as const) {
    test(`those of the package fade, or slide from and to one side of the screen, with keepMounted ${keepMounted}`, async ({ app, page }) => {
      await app.goto({
        a: { contentTransition: 'vfm-fade', keepMounted },
        b: { contentTransition: 'vfm-slide-down', keepMounted },
        c: { contentTransition: 'vfm-slide-up', keepMounted },
        h: { contentTransition: 'vfm-slide-right', keepMounted },
        k: { contentTransition: 'vfm-slide-left', keepMounted },
      })
      /** The styles that a layer comes from and goes to. */
      const outside = await page.evaluateHandle(() => {
        const outside: Record<string, Record<string, unknown>> = { enter: {}, leave: {} }
        new MutationObserver(() => {
          for (const layer of document.querySelectorAll('.vfm__content[class*="-active"]')) {
            const [, name, phase] = layer.className.match(/(vfm-\S+)-(enter|leave)-active/)!
            const frames = (layer.getAnimations()[0]?.effect as KeyframeEffect | undefined)?.getKeyframes() ?? []
            const frame = phase === 'enter' ? frames[0] : frames.at(-1)
            if (frame)
              outside[phase][name] = frame.opacity ?? frame.transform
          }
        }).observe(document, { subtree: true, childList: true, attributeFilter: ['class'] })
        return outside
      })
      await page.evaluate(() => Promise.all([
        ...(['a', 'b', 'c'] as const).map(name => fixture.open(name)),
        ...(['h', 'k'] as const).map(name => fixture.handle(name).open()),
      ]))
      await page.evaluate(() => fixture.closeAll())
      const expected = {
        'vfm-fade': '0',
        'vfm-slide-down': 'translateY(700px)',
        'vfm-slide-up': 'translateY(-700px)',
        'vfm-slide-right': 'translateX(1000px)',
        'vfm-slide-left': 'translateX(-1000px)',
      }
      expect(await outside.jsonValue()).toEqual({ enter: expected, leave: expected })
      expect(Math.min(...await timesOf(page, 'a', 'b', 'c', 'h', 'k'))).toBeGreaterThan(250)
    })
  }

  test('content that is centered with translate slides straight', async ({ app, page }) => {
    await app.goto({ a: {
      contentTransition: 'vfm-slide-down',
      contentStyle: { position: 'absolute', left: '50%', top: '50%', translate: '-50% -50%' },
    } })
    const drift = await page.evaluate(async () => {
      let drift = 0
      fixture.setShow('a', true)
      while (!fixture.log.includes('a:opened')) {
        await new Promise(requestAnimationFrame)
        const [root, content] = ['#a', '#a > .vfm__content'].map(selector => document.querySelector(selector)?.getBoundingClientRect())
        if (root && content)
          drift = Math.max(drift, Math.abs(content.x + content.width / 2 - root.x - root.width / 2))
      }
      return drift
    })
    expect(drift).toBeLessThan(1)
  })

  test('each layer goes at the end of its own, and the modal has closed with the slower one', async ({ app, page }) => {
    await app.goto({ a: { contentTransition: 'slow', overlayTransition: 'slower' } })
    await app.open('a')
    expect(await page.evaluate(() => new Promise((resolve) => {
      const [overlay, content] = ['overlay', 'content'].map(layer => document.querySelector(`#a > .vfm__${layer}`)!)
      new MutationObserver(() => {
        if (!content.checkVisibility())
          resolve(overlay.checkVisibility())
      }).observe(document, { subtree: true, childList: true, attributes: true })
      fixture.setShow('a', false)
    }))).toBe(true)
    await app.expectEvent('a', 'closed')
    expect(Math.min(...await timesOf(page, 'a'))).toBeGreaterThan(850)
  })

  test('without one it opens and closes at once, also when it can be swiped', async ({ app, page }) => {
    await app.goto({ b: { swipeToClose: 'down' } })
    const frames = await page.evaluateHandle(() => {
      const times: number[] = []
      requestAnimationFrame(function next(time) {
        times.push(time)
        requestAnimationFrame(next)
      })
      return times
    })
    for (const name of ['a', 'b'] as const) {
      await app.open(name)
      await app.close(name)
    }
    /** Not in milliseconds: on a busy machine each frame takes longer, but there are no more of them. */
    const counts = await frames.evaluate((times) => {
      const { samples } = fixture
      return samples.flatMap(({ event, at }, index) => /:before/.test(event) ? [times.filter(time => time > at && time < samples[index + 1].at).length] : [])
    })
    expect(counts).toHaveLength(4)
    expect(Math.max(...counts)).toBeLessThan(8)
  })

  test('one ends with the last of its properties, delay included, or after the duration it is given', async ({ app, page }) => {
    await app.goto({ a: { contentTransition: 'delayed' }, b: { contentTransition: { name: 'slow', duration: 800 } } })
    /** As if something in the content ended a transition of its own meanwhile. */
    await page.evaluate(() => document.addEventListener('transitionrun', () => {
      document.querySelector('#a-input')!.dispatchEvent(new TransitionEvent('transitionend', { bubbles: true }))
    }))
    await page.evaluate(() => Promise.all([fixture.open('a'), fixture.open('b')]))
    await page.evaluate(() => Promise.all([fixture.close('a'), fixture.close('b')]))
    expect(Math.min(...await timesOf(page, 'a'))).toBeGreaterThan(450)
    expect(Math.min(...await timesOf(page, 'b'))).toBeGreaterThan(750)
  })

  test('an overlay covered while it enters leaves again, and its modal has opened without it', async ({ app, page }) => {
    /** Without the cover it would not open before the test times out. */
    await app.goto({ a: { overlayTransition: { name: 'slow', duration: { enter: 60_000 } } } })
    const classes = await recordClasses(page, '#a > .vfm__overlay')
    await page.evaluate(() => fixture.setShow('a', true))
    await expect(app.overlay('a')).toContainClass('slow-enter-to')
    await app.open('b')
    await app.expectEvent('a', 'opened')
    await expect(app.overlay('a')).toBeHidden()
    expect(await classes.jsonValue()).toEqual([...pairsOf('slow', 'enter'), ...pairsOf('slow', 'leave')])
  })

  test('a state that changes back and forth within a frame ends with the last one', async ({ app, page }) => {
    await app.goto({ b: { contentTransition: 'vfm-fade', overlayTransition: 'vfm-fade' } })
    for (const name of ['a', 'b'] as const) {
      for (const changes of [[true, false], [true, false, true, false]]) {
        await page.evaluate(async ([name, changes]) => {
          for (const show of changes) {
            fixture.setShow(name, show)
            await new Promise(resolve => setTimeout(resolve))
          }
        }, [name, changes] as const)
        await expect(app.root(name)).toHaveCount(0)
        await app.expectLocked(false)
      }
      await app.open(name)
      await app.close(name)
    }
  })

  test('an animation without an end does not hold it up', async ({ app, page }) => {
    await app.goto({ a: { contentTransition: 'slow', contentClass: 'box endless' } })
    await app.open('a')
    await app.close('a')
    const times = await timesOf(page, 'a')
    expect(Math.min(...times)).toBeGreaterThan(350)
    expect(Math.max(...times)).toBeLessThan(5000)
  })

  test('one made of functions calls each of them once, and lasts until they are done', async ({ app, page }) => {
    await app.goto({ a: { contentTransition: 'hooks' }, b: { contentTransition: 'hooks', keepMounted: true } })
    for (const name of ['a', 'b'] as const) {
      await app.open(name)
      await app.close(name)
    }
    expect(await page.evaluate(() => fixture.hookCalls)).toEqual(['enter', 'leave', 'enter', 'leave'])
    expect(Math.min(...await timesOf(page, 'a', 'b'))).toBeGreaterThan(150)

    await app.clearLog()
    expect(await page.evaluate(async () => {
      fixture.hookCalls.splice(0)
      const opening = fixture.open('a')
      while (!fixture.hookCalls.length)
        await new Promise(resolve => setTimeout(resolve))
      return Promise.all([opening, fixture.close('a')])
    })).toEqual(['toggled-again', 'closed'])
    expect(await page.evaluate(() => fixture.hookCalls)).toEqual(['enter', 'enterCancelled', 'leave'])
    expect(await app.log()).not.toContain('a:opened')
  })

  test('one made of functions lasts as long as what an animation library returns', async ({ app, page, platform }) => {
    test.skip(platform === 'vue', 'Its functions are those of <Transition>.')
    await app.goto({ a: { contentTransition: 'library' } })
    await app.open('a')
    await app.close('a')
    expect(Math.min(...await timesOf(page, 'a'))).toBeGreaterThan(150)
  })

  test('one made of functions can cancel its animation when it is overtaken, which rejects the promise of that', async ({ app, page, platform }) => {
    test.skip(platform === 'vue', 'Its functions are those of <Transition>.')
    await app.goto({ a: { contentTransition: 'cancelled' } })
    expect(await page.evaluate(async () => {
      const opening = fixture.open('a')
      await new Promise(resolve => setTimeout(resolve, 60))
      return Promise.all([opening, fixture.close('a')])
    })).toEqual(['toggled-again', 'closed'])
  })

  test('one made of functions that are done at once has closed once', async ({ app }) => {
    const transition = { contentTransition: 'hooks done at once', overlayTransition: 'hooks done at once' }
    await app.goto({ a: transition })
    await app.open('a')
    await app.close('a')
    await app.expectLog(['a:beforeOpen', 'a:opened', 'a:beforeClose', 'a:closed'])
  })
})

test.describe('a closed modal', () => {
  test('is gone, and starts anew the next time', async ({ app, page }) => {
    test.skip(!!app.platform.inPlace, 'What the page has written stays as it is.')
    await app.goto()
    await app.open('a')
    await page.fill('#a-input', 'typed')
    await app.close('a')
    await expect(app.root('a')).toHaveCount(0)
    await app.open('a')
    await expect(page.locator('#a-input')).toHaveValue('hello')
  })

  for (const { keepMounted, style, size } of [
    { keepMounted: true, style: 'display: none;', size: null },
    { keepMounted: 'visibility', style: 'visibility: hidden;', size: { width: 200, height: 200 } },
  ] as const) {
    test(`kept mounted with "${style}" is in the page from the start, and keeps what was typed`, async ({ app, page }) => {
      const { inPlace } = app.platform
      test.skip(!!inPlace && keepMounted === 'visibility', 'A closed modal of the page takes no room.')
      await app.goto({ a: { keepMounted } })
      const styles = () => app.root('a').evaluate(root => [root, ...root.children].map(element => element.getAttribute('style')))
      /** Nothing is written on elements that the page owns. */
      const hidden = inPlace ? [null, null] : [style, style, style]
      expect(await styles()).toEqual(hidden)
      const box = await app.content('a').boundingBox()
      expect(box && { width: box.width, height: box.height }).toEqual(size)

      for (const value of ['hello', 'typed']) {
        await app.open('a')
        await app.expectLocked()
        await expect(page.locator('#a-input')).toHaveValue(value)
        await page.fill('#a-input', 'typed')
        await app.close('a')
        await app.expectLocked(false)
        await expect.poll(styles).toEqual(hidden)
      }
      const cycle = ['a:beforeOpen', 'a:opened', 'a:beforeClose', 'a:closed']
      expect(await app.log()).toEqual([...cycle, ...cycle])
      expect(await page.evaluate(() => fixture.samples.at(-1))).toMatchObject({ contentShown: false, zIndex: inPlace ? 'auto' : '1000' })
    })
  }

  test('opened from code is a new one the next time, unless it is kept alive', async ({ app, page }) => {
    await app.goto()
    for (const { name, keptAlive } of [{ name: 'h', keptAlive: false }, { name: 'k', keptAlive: true }] as const) {
      const change = (change: 'open' | 'close') => page.evaluate(([name, change]) => fixture.handle(name)[change](), [name, change] as const)
      await change('open')
      const root = await app.root(name).elementHandle()
      await page.fill(`#${name}-input`, 'typed')
      await change('close')
      await expect(app.root(name)).toHaveCount(keptAlive ? 1 : 0)
      await expect(app.root(name)).toBeHidden()
      await change('open')
      expect(await app.root(name).evaluate((element, root) => element === root, root)).toBe(keptAlive)
      await expect(page.locator(`#${name}-input`)).toHaveValue(keptAlive ? 'typed' : 'hello')
    }
  })

  test('kept alive outlives the component that created it, until it is destroyed', async ({ app, page }) => {
    await app.goto()
    await page.evaluate(async () => {
      await fixture.handle('h').open()
      await fixture.handle('k').open()
      fixture.mount('page', false)
    })
    await expect(app.root('h')).toHaveCount(0)
    await expect(app.root('k')).toBeVisible()
    await app.expectFocus('content of k')
    await page.keyboard.press('Escape')
    await app.expectEvent('k', 'closed')
    await app.expectLocked(false)
    await expect(app.root('k')).toHaveCount(1)
    await expect(app.root('k')).toBeHidden()
    expect(await page.evaluate(() => fixture.handle('k').open())).toBe('opened')
    await page.evaluate(() => fixture.handle('k').destroy())
    await expect(app.root('k')).toHaveCount(0)
    await app.expectLocked(false)
    expect((await app.log()).filter(entry => entry.startsWith('h:'))).toEqual(['h:beforeOpen', 'h:opened'])
  })
})
