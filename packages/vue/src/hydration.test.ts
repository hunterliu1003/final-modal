// @vitest-environment jsdom

import type { App } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, defineComponent, h, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { polyfillDialog } from './components/dialog.fixture'
import { createModalsProvider, createVfm, ModalsContainer, useModal, VueFinalDialog, VueFinalModal } from './index'

const Page = defineComponent({
  props: { onOpened: Function },
  setup(props) {
    useModal({
      component: VueFinalModal,
      attrs: { teleportTo: false, focusTrap: false, contentTransition: 'vfm-fade', onOpened: props.onOpened as () => void },
      slots: { default: 'Hello from setup' },
    }).open()
    return () => h('p', 'page')
  },
})

function createApp(onOpened?: () => void) {
  const app = createSSRApp({ render: () => [h(Page, { onOpened }), h(ModalsContainer)] })
  app.use(createVfm())
  return app
}

/** A browser hydrates a container that is in the page, with the server-rendered markup. */
async function serverRenderedContainer() {
  const container = document.body.appendChild(document.createElement('div'))
  container.innerHTML = await renderToString(createApp())
  return container
}

const hydrated: App[] = []

function hydrate(container: Element, onOpened?: () => void) {
  const app = createApp(onOpened)
  app.mount(container)
  hydrated.push(app)
}

afterEach(() => {
  hydrated.splice(0).forEach(app => app.unmount())
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

/** The page of a server that drops what Vue teleports, like the one of Astro. */
async function hydrateWithoutTeleports(props: { modelValue: boolean, displayDirective?: 'if' | 'show' }) {
  const create = () => createSSRApp({ render: () => h(VueFinalModal, { focusTrap: false, ...props }, () => 'Hello') }).use(createVfm())
  document.body.innerHTML = `<header></header><main></main><div id="app">${await renderToString(create())}</div>`
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  const app = create()
  app.mount('#app')
  hydrated.push(app)
  await nextTick()
  return error
}

describe('hydration', () => {
  it('renders the z-index of a modal opened in setup into the server HTML', async () => {
    const html = await renderToString(createApp())

    expect(html).toContain('z-index:1000')
  })

  it('hydrates a modal opened in setup already open, without an enter transition', async () => {
    const container = await serverRenderedContainer()
    const onOpened = vi.fn()

    hydrate(container, onOpened)
    const content = container.querySelector('.vfm__content')!

    expect(content.className).not.toMatch(/enter/)
    /** Settles by the next task instead of waiting for a transition end. */
    await new Promise(resolve => setTimeout(resolve))
    expect(onOpened).toHaveBeenCalledTimes(1)
  })

  it('hydrates a modal opened in setup with its content and without mismatches', async () => {
    const container = await serverRenderedContainer()
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})

    hydrate(container)

    const hydrationMessages = [...warn.mock.calls, ...error.mock.calls]
      .map(([message]) => String(message))
      .filter(message => message.includes('ydration'))
    expect(container.textContent).toContain('Hello from setup')
    expect(hydrationMessages).toEqual([])
  })

  it('starts from the status that the server has rendered', async () => {
    let rendered: string[] = []
    const Page = defineComponent(() => {
      const { status } = useModal({ defaultModelValue: true, attrs: { teleportTo: false, focusTrap: false } })
      return () => {
        rendered.push(status.value)
        return h('p', status.value)
      }
    })
    const create = () => createSSRApp({ render: () => [h(Page), h(ModalsContainer)] }).use(createVfm())
    document.body.innerHTML = `<div id="app">${await renderToString(create())}</div>`
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})

    rendered = []
    const app = create()
    app.mount('#app')
    hydrated.push(app)

    await vi.waitFor(() => expect(rendered).toEqual(['opened', 'opening', 'opened']))
    expect([...warn.mock.calls, ...error.mock.calls]).toEqual([])
  })

  const { ModalsProvider } = createModalsProvider()
  const openModal = () => h(VueFinalModal, { modelValue: true, teleportTo: false, focusTrap: false })
  it.each([
    { below: 'dialog', render: () => [h(VueFinalDialog, { modelValue: true }), openModal()], zIndexes: ['1002'] },
    { below: 'modal of another vfm', render: () => [openModal(), h(ModalsProvider, null, openModal)], zIndexes: ['1000', '1002'] },
  ])('gives a modal the place that it has over an open $below', async ({ render, zIndexes }) => {
    polyfillDialog()
    const create = () => createSSRApp({ render }).use(createVfm())
    document.body.innerHTML = `<div id="app">${await renderToString(create())}</div>`
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    const app = create()
    app.mount('#app')
    hydrated.push(app)

    expect([...document.querySelectorAll<HTMLElement>('.vfm')].map(modal => modal.style.zIndex)).toEqual(zIndexes)
    expect(warn.mock.calls).toEqual([])
  })

  for (const props of [{ modelValue: false }, { modelValue: true }, { modelValue: false, displayDirective: 'show' }] as const) {
    it(`leaves the page alone when the server has dropped what Vue teleported (${JSON.stringify(props)})`, async () => {
      const error = await hydrateWithoutTeleports(props)

      expect(document.querySelector('main')).not.toBeNull()
      expect(error).not.toHaveBeenCalled()
      expect([...document.querySelectorAll<HTMLElement>('.vfm')].filter(root => root.style.display !== 'none')).toHaveLength(props.modelValue ? 1 : 0)
    })
  }
})
