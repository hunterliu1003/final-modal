import type { ModalCloseResult, ModalId, ModalOpenResult, ModalStatus, ModalToggle } from '@final-modal/core'
import type { Component, CSSProperties, HTMLAttributes, MaybeRef, MaybeRefOrGetter, Ref } from 'vue'
import type { Template, TemplateAttrs, TemplateProps } from 'vue-use-template'

export type { ModalCloseResult, ModalId, ModalOpenResult, ModalStatus, ModalToggle }

export type StyleValue = string | CSSProperties | (string | CSSProperties)[]

/** A string slot is rendered as raw HTML, like `v-html`: never pass user-provided content as a string. */
export type ModalTemplate<T extends Component, K extends keyof TemplateAttrs<T> = keyof TemplateAttrs<T>> = Template<T, K>

type ModalSlots<T extends Component> = NonNullable<ModalTemplate<T>['slots']>
type ModalSlot = string | Component | (Omit<Template<Component>, 'attrs'> & { attrs?: MaybeRefOrGetter<Record<string, unknown>> })

/** What goes to the root of the modal although it is none of its props, such as its name for screen readers. */
type RootAttrs = HTMLAttributes & { [name: `data-${string}`]: unknown }

export type ModalAttrName<T extends Component> = keyof TemplateAttrs<T> | keyof RootAttrs

/** `K` is inferred from the names given in attrs, so that props only has to give the required props they leave out. */
export type UseModalOptions<T extends Component, K extends ModalAttrName<T> = keyof TemplateAttrs<T>> = {
  defaultModelValue?: boolean
  keepAlive?: boolean
  component?: T
  attrs?: MaybeRefOrGetter<{ [P in K]?: P extends keyof TemplateAttrs<T> ? TemplateAttrs<T>[P] : P extends keyof RootAttrs ? MaybeRef<RootAttrs[P]> : never }>
  emits?: ModalTemplate<T>['emits']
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
