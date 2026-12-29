import type { FinalModalElement } from '@final-modal/web'
import type { ContentNode, Name, State } from '../../../shared/fixture'
import { createHookTransitions, createLifecycle } from '@final-modal/core'
import { createModal, modals } from '@final-modal/web'
import { createFixture, readConfig } from '../../../shared/fixture'
import { contentHtml, optionsOf, pageHtml, rootAttributes } from './html'
import { outside } from './outside'
import '@final-modal/web/define'

const fixture = createFixture(readConfig(location.search))
if (fixture.config.outside)
  outside.open()

const app = document.getElementById('app')!
if (!app.hasAttribute('data-server-rendered'))
  app.innerHTML = pageHtml(fixture)

function listenTo(root: ParentNode, nodes: ContentNode[], close: () => void) {
  for (const { id, onClick, onKeydown, onMousedown } of nodes) {
    const element = root.querySelector<HTMLElement>(`#${id}`)
    if (onClick)
      element?.addEventListener('click', () => onClick(close))
    if (onKeydown)
      element?.addEventListener('keydown', onKeydown)
    if (onMousedown)
      element?.addEventListener('mousedown', onMousedown)
  }
}

/** A modal or a dialog of the page. */
function declared(name: Name) {
  const inner = document.getElementById(name)!
  const element = inner.closest<FinalModalElement>('final-modal, final-dialog')!
  const events = fixture.events(name)
  /** Other packages move it there themselves. */
  const moveTo = (place: string | ParentNode | false | undefined) => {
    if (place)
      (typeof place === 'string' ? document.querySelector(place)! : place).append(element)
  }
  moveTo(fixture.get().props[name].appendTo)
  Object.assign(element, optionsOf(fixture.get().props[name]).properties)
  element.addEventListener('beforeopen', event => events.beforeOpen({ stop: () => event.preventDefault() }))
  element.addEventListener('opened', events.opened)
  element.addEventListener('beforeclose', event => events.beforeClose({ stop: () => event.preventDefault() }))
  element.addEventListener('closed', events.closed)
  element.addEventListener('openchange', event => events.change(event.detail.open))
  element.addEventListener('clickoutside', events.clickOutside)
  listenTo(element, fixture.content(name), () => void element.close())
  if (inner instanceof HTMLDialogElement) {
    inner.addEventListener('cancel', events.cancel)
    inner.addEventListener('close', () => events.close(inner))
  }

  const place = document.createComment(name)
  return (state: State, before: State) => {
    const props = state.props[name]
    if (state.shows[name] !== before.shows[name])
      element.open = state.shows[name]
    if (props !== before.props[name]) {
      Object.assign(element, optionsOf(props).options)
      if (props.closedby)
        inner.setAttribute('closedby', props.closedby)
      if (props.appendTo !== before.props[name].appendTo)
        moveTo(props.appendTo)
    }
    const mounted = state.mounted.page && state.mounted[name]
    if (mounted && place.parentNode)
      place.replaceWith(element)
    else if (!mounted && element.parentNode)
      element.replaceWith(place)
  }
}

/** A dialog that the app makes itself, with the core. */
function own() {
  const dialog = document.querySelector<HTMLDialogElement>('#l')!
  const events = fixture.events('l')
  const transitions = createHookTransitions({ open: () => dialog.showModal(), close: () => dialog.close() }, queueMicrotask)
  const lifecycle = createLifecycle({
    owner: () => fixture.get().shows.l,
    afterRender: queueMicrotask,
    transitions,
    events: {
      openChange: events.change,
      beforeOpen: events.beforeOpen,
      opened: events.opened,
      beforeClose: events.beforeClose,
      closed: events.closed,
    },
  })
  const close = () => lifecycle.setOpen(false)
  listenTo(dialog, fixture.content('l'), close)
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault()
    close()
  })
  dialog.addEventListener('close', () => dialog.open || lifecycle.reportClosed())

  function update({ hidden }: State) {
    lifecycle.sync()
    if (hidden) {
      transitions.hide()
      lifecycle.suspend()
    }
    else {
      lifecycle.mount()
      transitions.mount()
    }
  }
  update(fixture.get())
  return update
}

/** A modal opened from code. */
function created(name: 'h' | 'k') {
  const props = fixture.get().props[name]
  const events = fixture.events(name)
  const status = () => events.status(modal.status)
  const modal = createModal({
    ...optionsOf(props).options,
    attributes: rootAttributes(name, props),
    keepMounted: name === 'k',
    content({ close }) {
      const nodes = document.createRange().createContextualFragment(contentHtml(fixture, name))
      listenTo(nodes, fixture.content(name), close)
      return nodes
    },
    onBeforeOpen(event) {
      events.beforeOpen({ stop: () => event.preventDefault() })
      queueMicrotask(() => event.defaultPrevented || status())
    },
    onOpened() {
      status()
      events.opened()
    },
    onBeforeClose(event) {
      events.beforeClose({ stop: () => event.preventDefault() })
      queueMicrotask(() => event.defaultPrevented || status())
    },
    onClosed() {
      status()
      events.closed()
    },
    onOpenChange: event => events.changeOnly(event.detail.open),
    onClickOutside: events.clickOutside,
  })
  return modal
}

const page = [...(['a', 'b', 'c', 'd', 'e'] as const).map(declared), own()]
const h = created('h')
const k = created('k')

let before = fixture.get()
fixture.subscribe(() => {
  const state = fixture.get()
  const last = before
  before = state
  page.forEach(update => update(state, last))
  if (fixture.config.hideable)
    document.getElementById('hideable')!.hidden = state.hidden
  if (!state.mounted.page)
    h.destroy()
  const { attributes, text } = state.props.h
  if (state.props.h !== last.props.h && h.element) {
    Object.entries(attributes ?? {}).forEach(([name, value]) => h.element!.setAttribute(name, value))
    h.element.querySelector('.box')!.insertAdjacentHTML('afterbegin', `<p id="h-text">${text}</p>`)
  }
})

const pageButton = document.getElementById('page-button')!
pageButton.addEventListener('click', () => pageButton.dataset.clicks = `${Number(pageButton.dataset.clicks) + 1}`)
document.getElementById('open-a')!.addEventListener('click', () => fixture.setShow('a', true))
document.getElementById('open-d')!.addEventListener('click', () => fixture.setShow('d', true))
document.getElementById('open-h')!.addEventListener('click', () => fixture.openHandle('h'))

const handleOf = (modal: typeof h) => ({ open: modal.open, close: modal.close, destroy: modal.destroy, status: () => modal.status })
fixture.connect({ ...modals, opened: () => modals.opened as string[], handles: { h: handleOf(h), k: handleOf(k) } })
