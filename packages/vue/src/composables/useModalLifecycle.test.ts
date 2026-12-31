// @vitest-environment jsdom
import type { ModalLifecycle } from '../index'
import { afterEach, describe, expect, it } from 'vitest'
import { createApp, defineComponent, h, KeepAlive, nextTick, ref, watch } from 'vue'
import { createVfm, modalComponentEmits, modalComponentProps, ModalsContainer, useModal, useModalLifecycle } from '../index'

const apps: { unmount: () => void }[] = []

afterEach(() => {
  apps.splice(0).forEach(app => app.unmount())
  document.body.innerHTML = ''
})

function mountApp() {
  const el = document.createElement('div')
  document.body.append(el)
  const app = createApp({ render: () => h(ModalsContainer) })
  app.use(createVfm()).mount(el)
  apps.push(app)
}

function settled<T>(promise: Promise<T> | undefined) {
  return Promise.race([promise, new Promise(resolve => setTimeout(resolve, 100, 'still pending'))])
}

/** A user's own modal whose transitions finish when the test says so. */
function createOwnModal() {
  const transitions: { opening: boolean, finish: () => void }[] = []
  function transition(opening: boolean) {
    return new Promise<void>(finish => transitions.push({ opening, finish }))
  }
  const OwnModal = defineComponent({
    props: modalComponentProps,
    emits: modalComponentEmits,
    setup(props, { emit }) {
      const { isOpen, status } = useModalLifecycle(props, emit, {
        open: () => transition(true),
        close: () => transition(false),
      })
      return () => h('div', { class: 'own-modal' }, [
        isOpen.value ? 'open' : 'closed',
        h('span', { class: 'status' }, status.value),
        h('button', { onClick: () => isOpen.value = false }),
      ])
    },
  })
  return { OwnModal, transitions }
}

describe('useModalLifecycle()', () => {
  it('lets useModal() settle open() and close() of a user component once its transitions finish', async () => {
    mountApp()
    const { OwnModal, transitions } = createOwnModal()
    const modal = useModal({ component: OwnModal })

    const opened = modal.open()
    await expect.poll(() => transitions.length).toBe(1)
    await expect(settled(opened)).resolves.toBe('still pending')
    transitions[0]!.finish()
    await expect(settled(opened)).resolves.toBe('opened')

    const closed = modal.close()
    await expect.poll(() => transitions.length).toBe(2)
    expect(transitions[1]!.opening).toBe(false)
    await expect(settled(closed)).resolves.toBe('still pending')
    transitions[1]!.finish()
    await expect(settled(closed)).resolves.toBe('closed')
    await nextTick()
    expect(document.querySelector('.own-modal')).toBeNull()
  })

  it('closes from inside the component and writes back modelValue', async () => {
    mountApp()
    const { OwnModal, transitions } = createOwnModal()
    const updates: boolean[] = []
    const modal = useModal({ component: OwnModal, attrs: { 'onUpdate:modelValue': (value: boolean) => updates.push(value) } })
    const opened = modal.open()
    await expect.poll(() => transitions.length).toBe(1)
    transitions[0]!.finish()
    await settled(opened)

    document.querySelector('button')!.click()
    await expect.poll(() => transitions.length).toBe(2)
    expect(updates).toEqual([false])
    transitions[1]!.finish()
    await expect.poll(() => document.querySelector('.own-modal')).toBeNull()
  })

  /** Nobody handles its rejection, which fails the whole run. */
  it('forgives a hook whose animation was cancelled', async () => {
    mountApp()
    const animate = () => Promise.reject(new DOMException('The user aborted a request.', 'AbortError'))
    const OwnModal = defineComponent({
      props: modalComponentProps,
      emits: modalComponentEmits,
      setup(props, { emit }) {
        useModalLifecycle(props, emit, { open: animate, close: animate })
        return () => h('div')
      },
    })
    const modal = useModal({ component: OwnModal })
    await expect(settled(modal.open())).resolves.toBe('opened')
    await expect(settled(modal.close())).resolves.toBe('closed')
  })

  it.each<[string, (modal: ModalLifecycle) => void]>([
    ['toggled twice', ({ toggle }) => [toggle(), toggle()]],
    ['opened and closed', ({ isOpen }) => [true, false].forEach(open => isOpen.value = open)],
  ])('stays closed when it was %s while its part of the page was hidden', async (_, ask) => {
    const shown = ref(true)
    let modal!: ModalLifecycle
    const OwnModal = defineComponent({
      props: modalComponentProps,
      emits: modalComponentEmits,
      setup(props, { emit }) {
        modal = useModalLifecycle(props, emit, { open: () => {}, close: () => {} })
        return () => h('div')
      },
    })
    const app = createApp({ render: () => h(KeepAlive, () => shown.value ? h(OwnModal) : null) })
    app.mount(document.body.appendChild(document.createElement('div')))
    apps.push(app)

    shown.value = false
    await nextTick()
    ask(modal)
    shown.value = true
    await nextTick()
    await settled(undefined)
    expect(modal.status.value).toBe('closed')
  })

  it('skips opened when the component is closed before it finished opening', async () => {
    mountApp()
    const { OwnModal, transitions } = createOwnModal()
    const events: string[] = []
    const modal = useModal({ component: OwnModal, attrs: { onOpened: () => events.push('opened'), onClosed: () => events.push('closed') } })
    const opened = modal.open()
    await expect.poll(() => transitions.length).toBe(1)

    document.querySelector('button')!.click()
    await expect.poll(() => transitions.length).toBe(2)
    transitions[0]!.finish()
    transitions[1]!.finish()

    await expect(settled(opened)).resolves.toBe('toggled-again')
    expect(events).toEqual(['closed'])
  })

  it('reports opening and closing while its transitions run, to useModal() and to the component', async () => {
    mountApp()
    const { OwnModal, transitions } = createOwnModal()
    const modal = useModal({ component: OwnModal })
    const shownStatus = () => document.querySelector('.status')?.textContent

    modal.open()
    await expect.poll(() => transitions.length).toBe(1)
    expect(modal.status.value).toBe('opening')
    expect(shownStatus()).toBe('opening')
    transitions[0]!.finish()
    await expect.poll(() => modal.status.value).toBe('opened')
    expect(shownStatus()).toBe('opened')

    document.querySelector('button')!.click()
    await expect.poll(() => transitions.length).toBe(2)
    expect(modal.status.value).toBe('closing')
    expect(shownStatus()).toBe('closing')
    transitions[1]!.finish()
    await expect.poll(() => modal.status.value).toBe('closed')
  })

  it('turns from opening to closing when the component closes before it finished opening', async () => {
    mountApp()
    const { OwnModal, transitions } = createOwnModal()
    const modal = useModal({ component: OwnModal })
    const statuses: string[] = []
    watch(modal.status, status => statuses.push(status), { flush: 'sync' })

    const opened = modal.open()
    await expect.poll(() => transitions.length).toBe(1)
    document.querySelector('button')!.click()
    await expect.poll(() => transitions.length).toBe(2)
    transitions[0]!.finish()
    transitions[1]!.finish()

    await expect(settled(opened)).resolves.toBe('toggled-again')
    expect(statuses).toEqual(['opening', 'closing', 'closed'])
  })

  it('reports closed once when the component unmounts after it closed', async () => {
    const { OwnModal, transitions } = createOwnModal()
    const statuses: string[] = []
    const shown = ref(true)
    const open = ref(true)
    const el = document.body.appendChild(document.createElement('div'))
    const app = createApp({ render: () => shown.value ? h(OwnModal, { modelValue: open.value, on_status: (status: string) => statuses.push(status) }) : null })
    app.mount(el)
    apps.push(app)
    await expect.poll(() => transitions.length).toBe(1)
    transitions[0]!.finish()
    await expect.poll(() => statuses.at(-1)).toBe('opened')

    open.value = false
    await expect.poll(() => transitions.length).toBe(2)
    transitions[1]!.finish()
    await expect.poll(() => statuses.at(-1)).toBe('closed')
    shown.value = false
    await nextTick()
    expect(statuses).toEqual(['opening', 'opened', 'closing', 'closed'])
  })
})
