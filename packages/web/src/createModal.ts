import type { ModalCloseResult, ModalOpenResult, ModalStatus } from '@final-modal/core'
import type { FinalModalElement, FinalModalEventMap } from './FinalModalElement'
import type { Opener } from './ModalElement'
import type { FinalModalOptions } from './options'
import { createModalHandle } from '@final-modal/core'
import { h } from './dom'
import { define } from './elements'
import { FROM_CODE, OPENER } from './ModalElement'
import { isServer } from './modals'

/** What a page with Trusted Types has in place of a string, when the app has types for that, such as `@types/trusted-types`. */
type TrustedHTML = typeof window extends { TrustedHTML: { prototype: infer HTML } } ? HTML : never

export interface CreateModalOptions extends FinalModalOptions {
  /**
   * What is in the modal: HTML, an element, a `<template>`, or a function that gives one of these each time it opens. An
   * element of its own is the box that a transition moves, everything else is put into a `<div>`. HTML has to be trusted.
   */
  content: string | TrustedHTML | Element | ((modal: CreateModalReturn) => string | TrustedHTML | Node)
  /** For `modals` to close it from elsewhere. They can open it only with `keepMounted`, once it was opened: before that it is not in the page. */
  modalId?: FinalModalOptions['modalId']
  /** For the `<final-modal>` element, for example `class` and `aria-labelledby`. */
  attributes?: Record<string, string> | undefined
  /**
   * Where to put it.
   * @default document.body
   */
  appendTo?: ParentNode | undefined
  /** Keep its element, with what was typed in it, once it has closed. Call `destroy()` when it is no longer needed. */
  keepMounted?: boolean | undefined
  /** Before it opens. `event.preventDefault()` keeps it closed. */
  onBeforeOpen?: ((event: FinalModalEventMap['beforeopen']) => void) | undefined
  /** Its enter transition has ended. */
  onOpened?: ((event: FinalModalEventMap['opened']) => void) | undefined
  /** Before it closes. `event.preventDefault()` keeps it open. */
  onBeforeClose?: ((event: FinalModalEventMap['beforeclose']) => void) | undefined
  /** Its leave transition has ended. */
  onClosed?: ((event: FinalModalEventMap['closed']) => void) | undefined
  /** It opened or closed by itself, such as by Esc. */
  onOpenChange?: ((event: FinalModalEventMap['openchange']) => void) | undefined
  /** A click outside the content while `clickToClose` is false. */
  onClickOutside?: ((event: FinalModalEventMap['clickoutside']) => void) | undefined
}

export interface CreateModalReturn {
  /** Resolves once it has opened, or with why it did not. */
  open: () => Promise<ModalOpenResult>
  /** Resolves once it has closed, or with why it did not. */
  close: () => Promise<ModalCloseResult>
  /** Takes it away at once, without its transition and its events. It can be opened again. */
  destroy: () => void
  /** Where it is right now. */
  readonly status: ModalStatus
  /** Its element, while it is in the page. */
  readonly element: FinalModalElement | undefined
}

/** Creates a modal to open from code. */
export function createModal({ content, attributes, appendTo, keepMounted, ...options }: CreateModalOptions): CreateModalReturn {
  let element: FinalModalElement | undefined

  const handle = createModalHandle({
    keepAlive: () => keepMounted,
    server: isServer,
    attach() {
      if (isServer)
        return false
      if (element)
        return true
      define()
      const place = appendTo ?? document.body
      const removed = () => created === element && handle.destroy()
      /** Without an id of its own, a morph of the page would turn it into another modal that the new page has. */
      const id = `final-modal-${Math.random().toString(36).slice(2)}`
      const created = Object.assign(h('final-modal', { id, ...attributes, [FROM_CODE]: '' }), { [OPENER]: { handle, place, removed } satisfies Opener })
      for (const [name, value] of Object.entries(options)) {
        if (name.startsWith('on'))
          created.addEventListener(name.slice(2).toLowerCase(), value as EventListener)
        else
          (created as Record<string, any>)[name] = value
      }
      created.append(boxed(nodesOf(typeof content === 'function' ? content(modal) : content)))
      element = created
      place.append(created)
      return true
    },
    detach() {
      element?.remove()
      element = undefined
    },
  })

  const modal: CreateModalReturn = {
    open: handle.open,
    close: handle.close,
    destroy: handle.destroy,
    get status() {
      return handle.get().status
    },
    get element() {
      return element
    },
  }
  return modal
}

function nodesOf(content: string | TrustedHTML | Node): Node {
  if (content instanceof Node && !(content instanceof HTMLTemplateElement))
    return content
  const template = content instanceof HTMLTemplateElement ? content : h('template')
  if (content !== template)
    template.innerHTML = content as string
  /** Not a clone, in which custom elements would stay undefined. */
  return document.importNode(template.content, true)
}

/** In one element, next to what is meant for a slot. */
function boxed(nodes: Node) {
  const fragment = document.createDocumentFragment()
  fragment.append(nodes)
  const content = [...fragment.childNodes].filter(node => node instanceof Element ? !node.slot : node.textContent!.trim())
  if (content.length !== 1 || !(content[0] instanceof Element))
    fragment.append(h('div', {}, ...content))
  return fragment
}
