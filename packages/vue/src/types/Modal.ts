import type { ModalCloseResult, ModalId, ModalOpenResult, ModalStatus, ModalToggle } from '@final-modal/core'
import type { Component, CSSProperties, HTMLAttributes, MaybeRef, MaybeRefOrGetter, Ref } from 'vue'
import type { Template, TemplateAttrs, TemplateProps } from 'vue-use-template'
import type { ComponentProps } from './Component'

export type { ModalCloseResult, ModalId, ModalOpenResult, ModalStatus, ModalToggle }

export type StyleValue = string | CSSProperties | (string | CSSProperties)[]

type ModalSlots<T extends Component> = NonNullable<Template<T>['slots']>
type ModalSlot = string | Component | (Omit<Template<Component>, 'attrs'> & { attrs?: MaybeRefOrGetter<Record<string, unknown>> })

type RootAttrName = 'class' | 'style' | 'id' | 'role' | 'lang' | 'dir' | 'tabindex' | 'inert' | `aria-${string}` | `on${string}`

/** What goes to the root of the modal although it is none of its props, such as its name for screen readers. */
type RootAttrs = Pick<HTMLAttributes, Extract<keyof HTMLAttributes, RootAttrName>> & { [name: `data-${string}` | `on${string}`]: unknown }

/** Any text or number will do for an attribute, and a listener may be for an event that the component does not declare. */
type RootAttr<P extends keyof RootAttrs> = RootAttrs[P] | (P extends `on${string}` ? object : (string & {}) | number | boolean | null | undefined)

/** The names of a component without types, such as one of `declare module '*.vue'`, are not known: it takes any. */
export type ModalAttrs<T extends Component> = [keyof TemplateAttrs<T>] extends [never]
  ? Record<PropertyKey, any>
  : TemplateAttrs<T> & { [P in Exclude<keyof RootAttrs, keyof ComponentProps<T>>]?: MaybeRef<RootAttr<P>> }

/** A string slot is rendered as raw HTML, like `v-html`: never pass user-provided content as a string. */
export type ModalTemplate<T extends Component, K extends keyof ModalAttrs<T> = keyof ModalAttrs<T>> = {
  component: T
  attrs?: MaybeRefOrGetter<{ [P in K]?: ModalAttrs<T>[P] }>
  emits?: Template<T>['emits']
  slots?: Template<T>['slots']
} & TemplateProps<T, K>

/** `K` is inferred from the names given in attrs, so that props only has to give the required props they leave out. */
export type UseModalOptions<T extends Component, K extends keyof ModalAttrs<T> = keyof ModalAttrs<T>> = {
  defaultModelValue?: boolean
  keepAlive?: boolean
  component?: T
  attrs?: MaybeRefOrGetter<{ [P in K]?: ModalAttrs<T>[P] }>
  emits?: Template<T>['emits']
  slots?: { [K in keyof ModalSlots<T>]?: MaybeRef<ModalSlots<T>[K] | ModalSlot> }
} & TemplateProps<T, K>

export interface UseModalReturnType {
  /** Called while the modal is opening, it settles with that opening. */
  open: () => Promise<ModalOpenResult>
  /** Called while the modal is closing, it settles with that closing. Called while it is opening, it closes it once it has opened. */
  close: () => Promise<ModalCloseResult>
  destroy: () => void
  status: Readonly<Ref<ModalStatus>>
}

export type ModalExposed = {
  modalId: Ref<undefined | ModalId>
  hideOverlay: Ref<undefined | boolean>
  overlayBehavior: Ref<undefined | 'auto' | 'persist'>
  overlayVisible: Ref<boolean>
  status: Readonly<Ref<ModalStatus>>
  toggle: ModalToggle
}
