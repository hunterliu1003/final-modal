import type { Dialog, LifecycleConfig, LifecycleEvents, LifecycleState, ModalCloseResult, ModalHandle, ModalId, ModalOpenResult, ModalState, ModalStatus } from '@final-modal/core'
import type { Definitions } from './options'
import { contains, getActiveElement, parentOf, unlockCopies } from '@final-modal/core'
import { pageModals } from './modals'
import { isSet } from './options'

/** What created an element from code, for whichever copy of this package defined the element. */
export const OPENER = Symbol.for('final-modal.opener.v1')

/** On each element created from code, also on the copies that Turbo and htmx keep of a page for Back. */
export const FROM_CODE = 'data-from-code'

export interface Opener {
  handle: ModalHandle
  /** Where the element goes, unless a dialog covers that. */
  place: ParentNode
  /** The page took the element away, for example with all that was in its `<body>`. */
  removed: () => void
}

export interface ModalEventMap {
  /** Before it opens. `preventDefault()` keeps it closed. */
  beforeopen: CustomEvent<null>
  /** Its enter transition has ended. */
  opened: CustomEvent<null>
  /** Before it closes. `preventDefault()` keeps it open. */
  beforeclose: CustomEvent<null>
  /** Its leave transition has ended. */
  closed: CustomEvent<null>
  /** It opened or closed by itself, or a change was prevented. Not when the page sets `open`. */
  openchange: CustomEvent<{ open: boolean }>
}

/** `addEventListener()` and `removeEventListener()` of an element with events of its own. */
export interface Listens<Target, Events> {
  <Name extends keyof Events>(type: Name, listener: (this: Target, event: Events[Name]) => unknown, options?: boolean | AddEventListenerOptions): void
  <Name extends keyof HTMLElementEventMap>(type: Name, listener: (this: Target, event: HTMLElementEventMap[Name]) => unknown, options?: boolean | AddEventListenerOptions): void
  (type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions): void
}

/** What a modal and a dialog of core have in common. */
interface Core extends Omit<Dialog, 'get' | 'mount' | 'setElement' | 'onCancel' | 'onClose'> {
  get: () => Readonly<LifecycleState & Partial<ModalState>>
  mount: (rendered?: boolean) => void
}

/** A server loads the module too, and creates no element. */
const BaseElement = (globalThis.HTMLElement ?? class {}) as typeof HTMLElement

const COMMANDS = new Map<string, boolean | undefined>([['--open', true], ['--close', false], ['--toggle', undefined]])

let upgrading = false

/** Runs what defines the elements. One that is open in the page already is on screen, so it must not enter again. */
export function upgrade(define: () => void) {
  upgrading = true
  try {
    define()
  }
  finally {
    upgrading = false
  }
}

export function emit(element: HTMLElement, type: string, init?: CustomEventInit) {
  return element.dispatchEvent(new CustomEvent(type, init))
}

/** What core tells of a modal, as events of its element. */
export function eventsOf(element: HTMLElement) {
  return {
    openChange: open => void emit(element, 'openchange', { detail: { open } }),
    beforeOpen: event => emit(element, 'beforeopen', { cancelable: true }) || event.stop(),
    opened: () => void emit(element, 'opened'),
    beforeClose: event => emit(element, 'beforeclose', { cancelable: true }) || event.stop(),
    closed: () => void emit(element, 'closed'),
  } satisfies Partial<LifecycleEvents>
}

/** Each element in the page looks whether its part of the page is hidden. */
const looks = new Set<(inFrame: boolean) => void>()
let looking = false

/** All of them at once: core puts modals that are mounted in the same task into the order in which they opened. */
function lookInNextFrame() {
  if (looking)
    return
  looking = true
  requestAnimationFrame(() => {
    looking = false
    for (const look of [...looks])
      look(true)
  })
}

/** What `<final-modal>` and `<final-dialog>` have in common: the open state, the options and their life in the page. */
export abstract class ModalElement<Options extends { modalId?: ModalId | undefined } = any> extends BaseElement {
  protected static definitions: Definitions<any>

  static get observedAttributes() {
    return ['open', 'id', 'role', 'aria-modal', 'popover', ...Object.values(this.definitions).flatMap(({ attribute = [] }) => attribute)]
  }

  /** Gives the elements a property for each option. */
  protected static accept(definitions: Definitions<any>) {
    this.definitions = definitions
    for (const [name, { initial }] of Object.entries(definitions)) {
      Object.defineProperty(this.prototype, name, {
        configurable: true,
        enumerable: true,
        get(this: ModalElement) {
          return this.options[name] ?? initial
        },
        set(this: ModalElement, value: unknown) {
          this.options[name] = value ?? undefined
          this.#queueUpdate()
        },
      })
    }
  }

  protected abstract readonly core: Core
  /** Has a size whenever the part of the page is shown that the modal is in, and the modal open. */
  protected abstract readonly probe: Element
  /** The options that were set, by a property or by an attribute: the last one counts. */
  protected readonly options = {} as Options

  /** On screen before the script was there. */
  #painted = upgrading && this.open
  /** It has its shadow root and its listeners. */
  #ready = false
  #mounted = false
  /** Open in a part of the page that is hidden. */
  #hidden = false
  /** What has the focus in it, which it loses when it is moved in the page. */
  #focused: HTMLElement | undefined
  #queued = false
  #status: ModalStatus = 'closed'
  /** jsdom has none. */
  readonly #sizes = globalThis.ResizeObserver && new ResizeObserver(() => {
    /** What it changes in the page is too late for the observer, and would be an error there. */
    lookInNextFrame()
    this.refresh()
  })

  /** Whether it is open. A change counts a moment later, together with the options that are set along with it. */
  get open(): boolean {
    return isSet(this.getAttribute('open'))
  }

  set open(open: boolean) {
    if (!open)
      this.removeAttribute('open')
    else if (!this.open)
      this.setAttribute('open', '')
  }

  /** Where it is right now. */
  get status(): ModalStatus {
    return this.core.get().status
  }

  /** Resolves once it has opened, or with why it did not. */
  show(): Promise<ModalOpenResult> {
    return this.toggle(true)
  }

  /** Resolves once it has closed, or with why it did not. */
  close(): Promise<ModalCloseResult> {
    return this.toggle(false)
  }

  /** Opens or closes it. Without `show`, it does the opposite of where it is heading. */
  toggle(show: true): Promise<ModalOpenResult>
  toggle(show: false): Promise<ModalCloseResult>
  toggle(show?: boolean): Promise<ModalOpenResult | ModalCloseResult>
  toggle(show?: boolean) {
    /** The property `open` that was set right before counts already. */
    if (show !== this.open)
      this.core.sync()
    return this.core.toggle(show)
  }

  connectedCallback() {
    /** `@final-modal/angular` has components with the same names, and marks their elements once it has created them. */
    if (this.hasAttribute('data-angular') || !this.ownerDocument.defaultView)
      return
    /** Nothing could close such a copy, and its buttons do nothing. */
    if (this.hasAttribute(FROM_CODE) && !this.opener) {
      this.remove()
      return
    }
    unlockCopies(this)
    if (!this.#ready) {
      this.#ready = true
      this.#takeProperties()
      this.#listen()
      this.build(this.attachShadow({ mode: 'open' }))
      this.adoptedCallback()
      this.core.subscribe(() => this.#changed())
    }
    const lost = document.activeElement === document.body ? this.#focused : undefined
    this.update()
    if (this.#mounted) {
      lost?.focus({ preventScroll: true })
      return
    }

    const loading = document.readyState === 'loading'
    /** The parser has yet to add what is in it. */
    this.#painted ||= loading && this.open && !this.hasChildNodes()
    /** Whoever put it into the page may open it by its id in the same task. */
    const forget = pageModals.add?.({ id: this.config().id, get: this.core.get, toggle: this.core.toggle })
    const mount = () => {
      forget?.()
      if (!this.isConnected)
        return
      this.#mounted = true
      looks.add(this.#look)
      this.update()
    }
    /** The scripts that listen to it may still come as well. */
    if (loading && this.#painted)
      document.addEventListener('DOMContentLoaded', mount, { once: true })
    else
      queueMicrotask(mount)
  }

  /** Moved with `moveBefore()`, it stays as it is. Without this method the browser would call the other two. */
  connectedMoveCallback() {
    this.update()
  }

  /** Moved into another document, such as the one of an iframe, it has lost its sheets. One without a window shows nothing. */
  adoptedCallback() {
    if (this.shadowRoot && this.ownerDocument.defaultView)
      this.shadowRoot.adoptedStyleSheets = this.sheets(this.ownerDocument)
  }

  disconnectedCallback() {
    queueMicrotask(() => {
      /** jsdom takes it out of the page when it closes, and has no document then. */
      if (this.isConnected || !this.#mounted || !globalThis.document)
        return
      this.#mounted = false
      this.#hidden = false
      looks.delete(this.#look)
      this.core.unmount()
      this.opener?.removed()
    })
  }

  attributeChangedCallback(name: string, _before: string | null, value: string | null) {
    const { definitions } = this.constructor as typeof ModalElement
    const option = Object.keys(definitions).find(key => definitions[key].attribute === name)
    if (option)
      this.options[option as keyof Options] = definitions[option].parse!(value) as any
    /** Nobody but the element holds the open state of a modal that was opened from code. */
    if (name === 'open' && this.opener && this.#mounted)
      this.core.setOpen(this.open)
    /** A morph takes away the attributes that it wrote itself. */
    else if (option || name === 'open' || name === 'id' || value === null)
      this.#queueUpdate()
  }

  /** Not from HTML, which a page with Trusted Types refuses. */
  protected abstract build(root: ShadowRoot): void

  /** For its shadow root, made for that document. */
  protected abstract sheets(document: Document): CSSStyleSheet[]

  /** Shows the state in the DOM. `waiting` for one that is open in the HTML, until core has opened it. */
  protected abstract render(waiting: boolean): void

  /** Hidden even for a moment while it mounts, one that is on screen would lose the focus of somebody who is in it. */
  protected refresh() {
    this.render((!this.#mounted || this.#painted) && this.open)
  }

  protected update() {
    if (!this.#ready)
      return
    this.core.sync()
    this.refresh()
    if (!this.#mounted || this.#hidden)
      return
    /** Also when it is mounted already: core puts back what a move in the page or a morph took away. */
    this.core.mount(this.#painted)
    this.#painted = false
  }

  /** Renders again when its size changes, until the modal has closed. */
  protected watch(element: Element) {
    this.#sizes?.observe(element)
  }

  protected get opener(): Opener | undefined {
    return (this as { [OPENER]?: Opener })[OPENER]
  }

  protected config() {
    const events = eventsOf(this)
    return {
      owner: () => this.opener ? undefined : this.open,
      handle: () => this.opener?.handle,
      /** Outside of the page it has none: one with the same id can be in its place already. */
      id: () => this.isConnected ? this.options.modalId ?? (this.id || undefined) : undefined,
      modals: pageModals,
      parent: {
        sync: () => this.outer()?.core.sync(),
        whenMounted: (callback) => {
          const outer = this.outer()
          outer ? outer.core.whenMounted(callback) : callback()
        },
      },
      afterRender: callback => queueMicrotask(() => this.isConnected && callback()),
      events: {
        ...events,
        openChange: (open) => {
          this.open = open
          /** Also when the attribute stays: what opened it from code has changed. */
          this.#queueUpdate()
          events.openChange(open)
        },
      },
    } satisfies Omit<LifecycleConfig, 'transitions'>
  }

  /** The modal it is declared in, also through the shadow roots between them. */
  protected outer(): ModalElement | undefined {
    for (let node = parentOf(this); node; node = parentOf(node)) {
      if (node instanceof ModalElement && node.#ready)
        return node
    }
  }

  #listen() {
    this.addEventListener('focusin', event => this.#focused = event.composedPath()[0] as HTMLElement)
    /** In Chromium also for a move, which has to be over then. */
    this.addEventListener('focusout', () => queueMicrotask(() => {
      if (!contains(this, getActiveElement(this)))
        this.#focused = undefined
    }))
    this.addEventListener('command', (event) => {
      const { command } = event as CommandEvent
      if (COMMANDS.has(command))
        this.toggle(COMMANDS.get(command))
    })
  }

  /** A property that was set before the element was defined hides the one of the class. */
  #takeProperties() {
    const own = this as Record<string, unknown>
    for (const name of ['open', ...Object.keys((this.constructor as typeof ModalElement).definitions)]) {
      if (!Object.hasOwn(this, name))
        continue
      const value = own[name]
      delete own[name]
      own[name] = value
    }
  }

  #queueUpdate() {
    if (this.#queued)
      return
    this.#queued = true
    queueMicrotask(() => {
      this.#queued = false
      if (this.isConnected)
        this.update()
    })
  }

  #changed() {
    this.refresh()
    const { status, layers } = this.core.get()
    if (status !== this.#status) {
      if (this.#status === 'closed')
        this.watch(this.probe)
      else if (status === 'closed')
        this.#sizes?.disconnect()
      this.#status = status
      queueMicrotask(() => this.#look())
    }
    /** At once when a transition has ended: it also does so because it got hidden, which core must not report as opened. */
    else if (!layers?.content.classes && !layers?.overlay.classes) {
      this.#look()
    }
  }

  /** Hidden with the part of the page it is in, it would still lock the scroll and hold the focus. */
  readonly #look = (inFrame = false) => {
    const hidden = this.status !== 'closed' && this.probe.checkVisibility?.() === false
    if (!this.#mounted || hidden === this.#hidden)
      return
    if (!hidden && !inFrame) {
      lookInNextFrame()
      return
    }
    this.#hidden = hidden
    if (hidden)
      this.core.suspend()
    else
      this.update()
  }
}
