import type { FocusTrap } from 'focus-trap'
import { lockStateMap } from '@final-modal/scroll-lock'
import { createFocusTrap } from 'focus-trap'

/**
 * `a`, `b` and `c` are modals, `d` and `e` are dialogs, `h` and `k` are opened from code, `k` stays mounted while closed, `o`
 * outside of any component, and `l` is a dialog that the app makes itself, the way the docs show it.
 */
export type Name = 'a' | 'b' | 'c' | 'd' | 'e' | 'h' | 'k' | 'l' | 'o'
const NAMES: Name[] = ['a', 'b', 'c', 'd', 'e', 'h', 'k', 'l', 'o']

export type ContentKind = 'default' | 'empty' | 'form' | 'inputs' | 'focus-on-mount' | 'list' | 'text' | 'stops-esc' | 'prevents-esc' | 'stops-mousedown'

/** What a test sets on a modal, in the names every package but the one for Vue uses. The app of each platform passes them on. */
export interface Props {
  modalId?: string | number
  /** A selector, or `closed shadow root` for one that the page has. */
  appendTo?: string | false
  keepMounted?: boolean | 'visibility'
  hideOverlay?: boolean
  overlayBehavior?: 'auto' | 'persist'
  /** `hooks` animates with the hooks of the platform, done after 200 ms, and `hooks done at once` right away. `library` and `cancelled` return what they started. */
  overlayTransition?: string | Record<string, unknown>
  contentTransition?: string | Record<string, unknown>
  clickToClose?: boolean
  escToClose?: boolean
  background?: 'interactive' | 'non-interactive'
  /** `setReturnFocus: 'as given'` for a function that returns what it is given. */
  focusTrap?: false | Record<string, unknown>
  lockScroll?: boolean
  reserveScrollBarGap?: boolean
  zIndexFn?: any
  swipeToClose?: 'none' | 'up' | 'right' | 'down' | 'left'
  threshold?: number
  showSwipeBanner?: boolean
  preventNavigationGestures?: boolean
  /** Renders `<div id="banner">` in place of the bars. */
  swipeBanner?: boolean
  /** Of the dialog. */
  modal?: boolean
  closedby?: 'any' | 'closerequest' | 'none'
  /** Of the modals opened from code. */
  defaultOpen?: boolean
  /** Attributes for the root. */
  attributes?: Record<string, string>
  class?: string
  style?: Record<string, string>
  contentClass?: string
  contentStyle?: Record<string, string>
  overlayClass?: string
  overlayStyle?: Record<string, string>
  /** A paragraph in front of the content. */
  text?: string
}

export interface Config extends Partial<Record<Name, Props>> {
  content?: Partial<Record<Name, ContentKind>>
  /** Open from the first render, also on the server. */
  open?: Name[]
  /** Opened by its id as soon as the component that declares it has mounted. */
  openFirst?: Name
  /** The one is declared in the content of the other rather than beside it, or created by its component. An overlay is one of the CDK of Angular. */
  inside?: 'b-in-a' | 'e-in-d' | 'h-in-k' | 'h-in-overlay'
  /** `d` is declared in the content of `a`. */
  dialogInside?: boolean
  /** The dialog that `a` opens over, where a modal stays in place and has to be declared in there. */
  over?: 'd' | 'e'
  /** Where `a` and `b` are declared. */
  place?: 'scroller' | 'relative'
  /** The open state is bound, but what the modal writes back is ignored. */
  oneWay?: Name[]
  /** The button in `h` and `k` closes them by an open state that their component binds. */
  bindsOpen?: boolean
  containers?: 0 | 1 | 2
  /** Without the plugin, for a platform that has one. No modal is declared then, because each needs it. */
  manager?: boolean
  /** `fixture.hide()` can hide what `page` declares and bring it back, for a platform that keeps the state of a hidden tree. */
  hideable?: boolean
  /** `o`, which a module creates, is opened before the app renders, on the server and in the browser. */
  outside?: boolean
  /** Classes on `<html>`, see fixture.css. */
  css?: ('classic-scrollbars' | 'html-overflow' | 'stable-gutter' | 'transformed' | 'transformed-page' | 'zoomed' | 'dialog-transition')[]
}

/** An element of the content of a modal, for each platform to render in its own way. */
export interface ContentNode {
  tag: 'button' | 'input' | 'div' | 'p' | 'form'
  id?: string
  class?: string
  text?: string
  type?: string
  /** The initial text of an input. */
  value?: string
  /** `dialog` for a form that closes the dialog. */
  method?: string
  /** Focused by the content itself once it is mounted. */
  focusOnMount?: boolean
  onClick?: (close: () => void) => void
  onKeydown?: (event: { key: string, stopPropagation: () => void, preventDefault: () => void }) => void
  onMousedown?: (event: { stopPropagation: () => void }) => void
  children?: ContentNode[]
}

export interface State {
  shows: Record<Name, boolean>
  /** `page` is the component that declares every modal and creates `h` and `k`. */
  mounted: Record<Name | 'page', boolean>
  hidden: boolean
  containers: [boolean, boolean]
  props: Record<Name, Props>
}

type Result = Promise<string> | undefined

interface Handle {
  /** `as` gives it the props of another one, on a platform that `opensWithProps`. */
  open: (as?: Name) => Promise<string>
  close: () => Promise<string>
  destroy: () => void
  status: () => string
}

/** What the app of a platform gives the tests, once it runs. */
export interface Platform {
  open: (id: string | number) => Result
  close: (id: string | number) => Result
  toggle: (id: string | number, show?: boolean) => Result
  closeAll: () => Promise<PromiseSettledResult<string>[]>
  opened: () => readonly { modalId: PropertyKey | undefined, status: string, close: () => Promise<string> }[]
  handles: Record<'h' | 'k', Handle>
  /** What an app waits for before it touches what a change has rendered, where the framework has such a thing. */
  rendered?: () => unknown
}

export interface Sample {
  event: string
  at: number
  rootConnected: boolean
  contentShown: boolean
  transitioning: boolean
  bodyOverflow: string
  zIndex: string
}

interface Reaction {
  open?: Name
  close?: Name
  focus?: string
  /** Only the next time the event comes. */
  once?: boolean
}

export function readConfig(search: string): Config {
  return JSON.parse(new URLSearchParams(search).get('config') ?? '{}')
}

function each<K extends string, T>(names: readonly K[], value: (name: K) => T) {
  return Object.fromEntries(names.map(name => [name, value(name)])) as Record<K, T>
}

const Z_INDEX: Record<string, (context: { index: number }) => number | undefined> = {
  'from-5000': ({ index }) => 5000 + index,
  'none': () => undefined,
}

/** Functions and elements cannot be in the JSON of the config, so it has names for them. */
function resolveProps({ zIndexFn, contentTransition, overlayTransition, appendTo, ...props }: Props): Props {
  return {
    ...props,
    ...(props.focusTrap && props.focusTrap.setReturnFocus === 'as given' && { focusTrap: { ...props.focusTrap, setReturnFocus: (element: Element) => element } }),
    ...(appendTo !== undefined && { appendTo: appendTo === 'closed shadow root' ? createClosedRoot() as any : appendTo }),
    ...(zIndexFn && { zIndexFn: Z_INDEX[zIndexFn] }),
    ...(contentTransition && { contentTransition: resolveTransition(contentTransition) }),
    ...(overlayTransition && { overlayTransition: resolveTransition(overlayTransition) }),
  }
}

function createClosedRoot() {
  const host = document.createElement('div')
  document.body.append(host)
  return host.attachShadow({ mode: 'closed' })
}

/** One the app has itself, around two buttons at the end of the page. */
function createOwnTrap(): FocusTrap {
  const panel = document.createElement('div')
  panel.innerHTML = '<button id="trap-one">One</button><button id="trap-two">Two</button>'
  document.body.append(panel)
  return createFocusTrap(panel, { onDeactivate: () => panel.remove() }).activate()
}

export const hookCalls: string[] = []

function resolveTransition(transition: string | Record<string, unknown>) {
  if (transition === 'hooks done at once') {
    const end = (_: Element, done: () => void) => done()
    return { css: false, onEnter: end, onLeave: end }
  }
  if (transition === 'library') {
    /** The tween of a library that moves things by script: it can be awaited, but is neither a promise nor an animation of the browser. */
    const tween = () => ({ then: (resolve: () => void) => void setTimeout(resolve, 200) })
    return { onEnter: tween, onLeave: tween }
  }
  if (transition === 'cancelled') {
    const animate = (element: Element) => element.animate({ opacity: [0, 1] }, 200).finished
    return { onEnter: animate, onLeave: animate, onEnterCancelled: (element: Element) => element.getAnimations().forEach(animation => animation.cancel()) }
  }
  if (transition !== 'hooks')
    return transition
  const wait = (name: string) => (_: Element, done: () => void) => {
    hookCalls.push(name)
    setTimeout(done, 200)
  }
  return {
    css: false,
    onEnter: wait('enter'),
    onEnterCancelled: () => hookCalls.push('enterCancelled'),
    onLeave: wait('leave'),
    onLeaveCancelled: () => hookCalls.push('leaveCancelled'),
  }
}

export type Fixture = ReturnType<typeof createFixture>

/** Everything of the page that has nothing to do with a framework: its state, what the modals report, and `window.fixture`. */
export function createFixture(config: Config) {
  let state: State = {
    shows: each(NAMES, name => !!config.open?.includes(name)),
    mounted: { ...each(NAMES, () => config.manager !== false), page: true },
    hidden: false,
    containers: [config.containers !== 0, config.containers === 2],
    props: each(NAMES, name => ({ modalId: name, ...resolveProps(config[name] ?? {}) })),
  }
  const listeners = new Set<() => void>()
  const log: string[] = []
  const samples: Sample[] = []
  const statuses = each(NAMES, (): string[] => [])
  const stops: { name: Name, change: 'open' | 'close', late: boolean }[] = []
  const reactions: { name: Name, event: string, reaction: Reaction }[] = []
  /** What each `close` of a reaction resolved with. */
  const reactionResults: string[] = []
  let platform: Platform | undefined

  function set(patch: Partial<State>) {
    state = { ...state, ...patch }
    listeners.forEach(listener => listener())
  }

  function setShow(name: Name, value: boolean) {
    set({ shows: { ...state.shows, [name]: value } })
  }

  function report(name: Name, event: string) {
    if (typeof document === 'undefined')
      return
    log.push(`${name}:${event}`)
    samples.push(sampleOf(name, event))
    for (const item of reactions.filter(item => item.name === name && item.event === event)) {
      const { reaction } = item
      if (reaction.once)
        reactions.splice(reactions.indexOf(item), 1)
      if (reaction.open)
        setShow(reaction.open, true)
      if (reaction.close)
        platform!.close(reaction.close)?.then(result => reactionResults.push(result))
      if (reaction.focus)
        document.querySelector<HTMLElement>(reaction.focus)!.focus()
    }
  }

  function before(name: Name, change: 'open' | 'close', event: { stop: () => void }) {
    report(name, change === 'open' ? 'beforeOpen' : 'beforeClose')
    const index = stops.findIndex(stop => stop.name === name && stop.change === change)
    if (index === -1)
      return
    const [{ late }] = stops.splice(index, 1)
    if (late)
      Promise.resolve().then(event.stop)
    else
      event.stop()
  }

  return {
    config,
    get: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    setShow,
    /** What the platform listens to on each modal. */
    events: (name: Name) => ({
      beforeOpen: (event: { stop: () => void }) => before(name, 'open', event),
      opened: () => report(name, 'opened'),
      beforeClose: (event: { stop: () => void }) => before(name, 'close', event),
      closed: () => report(name, 'closed'),
      clickOutside: () => report(name, 'clickOutside'),
      change(open: boolean) {
        report(name, `update:${open}`)
        if (!config.oneWay?.includes(name))
          setShow(name, open)
      },
      /** Of a modal opened from code: nobody else holds its open state. */
      changeOnly: (open: boolean) => report(name, `update:${open}`),
      status: (status: string) => statuses[name].push(status),
      cancel(event: { preventDefault: () => void }) {
        report(name, 'cancel')
        const index = reactions.findIndex(item => item.name === name && item.event === 'prevent-cancel')
        if (index !== -1)
          event.preventDefault()
      },
      close: (dialog: HTMLDialogElement) => report(name, `close(${dialog.returnValue})`),
    }),
    openHandle: (name: 'h' | 'k') => platform!.handles[name].open(),
    content: (name: Name, text?: string): ContentNode[] => [
      ...(text ? [{ tag: 'p' as const, id: `${name}-text`, text }] : []),
      ...contentOf(name, config.content?.[name] ?? 'default', next => setShow(next, true)),
    ],
    /** Call once the app runs in a browser. */
    connect(to: Platform) {
      platform = to
      if (config.openFirst)
        void to.open(config.openFirst)
      Object.assign(window, {
        fixture: {
          log,
          samples,
          hookCalls,
          reactionResults,
          statuses: (name: Name) => statuses[name],
          open: to.open,
          close: to.close,
          toggle: to.toggle,
          closeAll: to.closeAll,
          openModals: to.opened,
          opened: () => to.opened().map(modal => modal.modalId),
          handle: (name: 'h' | 'k') => to.handles[name],
          rendered: to.rendered,
          setShow,
          getShow: (name: Name) => state.shows[name],
          setProps: (name: Name, patch: Props) => set({ props: { ...state.props, [name]: { ...state.props[name], ...resolveProps(patch) } } }),
          stopNext: (name: Name, change: 'open' | 'close', late = false) => stops.push({ name, change, late }),
          onEvent: (name: Name, event: string, reaction: Reaction = {}) => reactions.push({ name, event, reaction }),
          mount: (name: Name | 'page', value: boolean) => set({ mounted: { ...state.mounted, [name]: value } }),
          hide: (hidden: boolean) => set({ hidden }),
          mountContainer: (index: 0 | 1, value: boolean) => set({ containers: index === 0 ? [value, state.containers[1]] : [state.containers[0], value] }),
          trapFocus: createOwnTrap,
          lockCount: (selector: string) => lockStateMap.get(document.querySelector<HTMLElement>(selector)!)?.count ?? 0,
        },
      })
    },
  }
}

function sampleOf(name: Name, event: string): Sample {
  const root = document.getElementById(name)
  const content = root instanceof HTMLDialogElement ? root : root?.querySelector<HTMLElement>('.vfm__content')
  return {
    event: `${name}:${event}`,
    at: performance.now(),
    rootConnected: !!root?.isConnected,
    contentShown: !!content?.checkVisibility({ visibilityProperty: true }),
    transitioning: !!content?.getAnimations().length,
    bodyOverflow: getComputedStyle(document.body).overflowY,
    zIndex: root ? getComputedStyle(root).zIndex : '',
  }
}

const NEXT: Partial<Record<Name, Name>> = { a: 'b', b: 'c', d: 'a', e: 'a' }

function contentOf(name: Name, kind: ContentKind, open: (name: Name) => void): ContentNode[] {
  const input: ContentNode = { tag: 'input', id: `${name}-input`, value: 'hello' }
  const close: ContentNode = { tag: 'button', id: `${name}-close`, text: 'Close', onClick: close => close() }
  const next = NEXT[name]
  const opener: ContentNode[] = next ? [{ tag: 'button', id: `${name}-open-${next}`, text: `Open ${next}`, onClick: () => open(next) }] : []

  switch (kind) {
    case 'empty':
      return []
    case 'inputs':
      return [{ tag: 'input', id: `${name}-one` }, { tag: 'input', id: `${name}-two` }]
    case 'focus-on-mount':
      return [{ ...input, focusOnMount: true }, close]
    case 'list':
      return [
        { tag: 'div', id: `${name}-list`, class: 'list', children: Array.from({ length: 30 }, (_, index) => ({ tag: 'p', text: `Item ${index}` })) },
        input,
      ]
    case 'text':
      return [{ tag: 'p', id: `${name}-text`, text: 'Some text to select, long enough to drag over it with the mouse.' }]
    case 'stops-esc':
      return [{ ...input, onKeydown: event => event.key === 'Escape' && event.stopPropagation() }, close]
    case 'prevents-esc':
      return [{ ...input, onKeydown: event => event.key === 'Escape' && event.preventDefault() }, close]
    case 'stops-mousedown':
      return [{ tag: 'div', id: `${name}-stops`, class: 'fill', text: 'Stops mousedown', onMousedown: event => event.stopPropagation() }]
    case 'form':
      return [input, close, { tag: 'form', method: 'dialog', children: [{ tag: 'button', id: `${name}-submit`, value: 'yes', text: 'Submit' }] }]
    default:
      if (name === 'd') {
        return [
          input,
          { tag: 'input', id: 'd-input-2' },
          ...opener,
          { tag: 'button', id: 'd-open-e', text: 'Open e', onClick: () => open('e') },
          close,
          { tag: 'input', id: 'd-file', type: 'file' },
          { tag: 'form', method: 'dialog', children: [{ tag: 'button', id: 'd-submit', value: 'yes', text: 'Submit' }] },
        ]
      }
      return [...opener, input, close]
  }
}
