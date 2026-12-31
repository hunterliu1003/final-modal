import type { StoppableEvent } from '@final-modal/core'
import { createHookTransitions, createLifecycle } from '@final-modal/core'
import { expect, it } from 'vitest'

type Owner = 'nobody' | 'v-model' | 'a controlled prop'
const STEPS = ['open', 'close', 'toggle', 'open inside', 'close inside', 'owner opens', 'owner closes', 'hide', 'show', 'stop the next', 'finish', 'a moment'] as const
type Step = typeof STEPS[number]

async function moments(count: number) {
  while (count--)
    await null
}

/** Takes these steps with one modal, in a part of the page that can be hidden, and returns what is wrong in the end. */
async function play(owner: Owner, steps: Step[]) {
  const problems = new Set<string>()
  const results: Promise<unknown>[] = []
  const transitions: (() => void)[] = []
  const rendered: (() => void)[] = []
  let model: boolean | undefined = owner === 'nobody' ? undefined : false
  let prop: boolean | undefined = model
  let [hidden, away, shown, rendering, stopsNext] = [false, false, false, false, false]
  /** What was asked for last, and what `beforeOpen` or `beforeClose` let through since. */
  let wish = false
  let passed: boolean | undefined

  function render() {
    if (rendering)
      return
    rendering = true
    queueMicrotask(() => {
      rendering = false
      if (prop !== model) {
        prop = model
        lifecycle.sync()
      }
      rendered.splice(0).forEach(callback => callback())
      hideOrShow()
    })
  }
  function hideOrShow() {
    if (hidden === away)
      return
    away = hidden
    if (away) {
      hooks.hide()
      if (shown)
        problems.add('still shows in a hidden part')
      lifecycle.suspend()
    }
    else {
      lifecycle.mount()
      hooks.mount()
    }
  }
  function afterRender(callback: () => void) {
    rendered.push(callback)
    render()
  }
  function transition(open: boolean) {
    if (open && away)
      problems.add('shows in a hidden part')
    shown = open
    return new Promise<void>(resolve => transitions.push(resolve))
  }
  function before(open: boolean, event: StoppableEvent) {
    passed = stopsNext ? undefined : open
    if (!stopsNext)
      return
    stopsNext = false
    wish = !open
    event.stop()
  }
  function own(open: boolean) {
    if (passed === !open)
      passed = undefined
    model = open
    render()
  }
  function change(open: boolean) {
    if (passed !== open)
      problems.add(`${open ? 'opens' : 'closes'} without asking`)
    passed = undefined
  }

  const hooks = createHookTransitions({ open: () => transition(true), close: () => transition(false) }, afterRender)
  const lifecycle = createLifecycle({
    owner: () => prop,
    controlled: owner === 'a controlled prop',
    events: {
      openChange: open => owner === 'nobody' || own(open),
      beforeOpen: event => before(true, event),
      beforeClose: event => before(false, event),
      statusChange: status => status.endsWith('ing') && change(status === 'opening'),
    },
    afterRender,
    transitions: hooks,
  })
  async function finish() {
    for (let i = 0; i < 5; i++) {
      transitions.splice(0).forEach(done => done())
      await moments(12)
    }
  }
  function toggle(open: boolean, given?: boolean) {
    wish = open
    results.push(lifecycle.toggle(given))
  }
  function setOpen(open: boolean) {
    wish = open
    lifecycle.setOpen(open)
  }
  async function ownerSets(open: boolean) {
    if (owner === 'nobody')
      return
    await moments(12)
    wish = open
    own(open)
    await moments(12)
  }
  function hide(next: boolean) {
    hidden = next
    /** A custom element hears of it at once. */
    owner === 'nobody' ? hideOrShow() : render()
  }
  const take: Record<Step, () => unknown> = {
    'open': () => toggle(true, true),
    'close': () => toggle(false, false),
    'toggle': () => toggle(!wish),
    'open inside': () => setOpen(true),
    'close inside': () => setOpen(false),
    'owner opens': () => ownerSets(true),
    'owner closes': () => ownerSets(false),
    'hide': () => hide(true),
    'show': () => hide(false),
    'stop the next': () => stopsNext = true,
    finish,
    'a moment': () => moments(1),
  }

  lifecycle.mount()
  hooks.mount()
  for (const step of steps) {
    const pause = take[step]()
    if (pause instanceof Promise)
      await pause
  }
  stopsNext = false
  await finish()
  hide(false)
  await finish()

  const { open, status } = lifecycle.get()
  if (open !== wish || status !== (wish ? 'opened' : 'closed'))
    problems.add(`is ${status}`)
  if (shown !== open)
    problems.add(shown ? 'still shows' : 'does not show')
  if (owner !== 'nobody' && model !== open)
    problems.add(`its owner holds ${model}`)
  if (await Promise.race([Promise.all(results), moments(50).then(() => 'pending')]) === 'pending')
    problems.add('a promise stays pending')
  return [...problems]
}

async function shortest(owner: Owner, steps: Step[]) {
  for (let i = 0; i < steps.length;) {
    const fewer = steps.filter((_, index) => index !== i)
    if ((await play(owner, fewer)).length)
      steps = fewer
    else
      i++
  }
  return `${steps.join(', ')} → ${(await play(owner, steps)).join(', ')}`
}

it.each<Owner>(['nobody', 'v-model', 'a controlled prop'])('ends as it was asked for last, in whatever order, with %s as the owner of its state', async (owner) => {
  let seed = 1
  const random = (below: number) => (seed = seed * 48271 % 2147483647) % below
  const failures = new Set<string>()
  for (let run = 0; run < 6000 && failures.size < 5; run++) {
    const steps = Array.from({ length: 2 + random(8) }, () => STEPS[random(STEPS.length)]!)
    if ((await play(owner, steps)).length)
      failures.add(await shortest(owner, steps))
  }
  expect([...failures]).toEqual([])
})
