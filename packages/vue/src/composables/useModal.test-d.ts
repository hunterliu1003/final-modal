/** Checked by vue-tsc in the typecheck script: Vitest's type checker cannot read the .vue files these types come from. */
import type { Component, DefineComponent } from 'vue'
import type { ModalCloseResult, ModalOpenResult, ModalStatus } from '../index'
import type { ComponentProps, ModalTemplate, UseModalOptions } from '../types'
import { computed, defineComponent, reactive, ref } from 'vue'
import { createModalsProvider, defineModal, useModal, useModalSlot, useVfm, VueFinalModal } from '../index'
// @ts-expect-error a JavaScript module without types
import Untyped from '../untyped.fixture.js'

const ModalConfirm = defineComponent({
  props: { title: { type: String, required: true }, count: { type: Number, required: true }, note: String },
  emits: { confirm: (_value: number) => true },
  setup: () => () => null,
})
const ModalPlain = defineComponent({ setup: () => () => null })
const title = ref('Hello')

export function takesEachRequiredPropFromAttrsOrProps() {
  useModal({ component: ModalConfirm, attrs: { title: 'Hello' }, props: { count: 1 } })
  useModal({ component: ModalConfirm, attrs: { class: 'z-50' }, props: computed(() => ({ title: title.value, count: 1 })) })
  useModal({ component: ModalConfirm, attrs: () => ({ title: title.value, count: 1, onConfirm: (_value: number) => {} }) })
  useModal({ component: ModalConfirm, attrs: { title, count: ref(1) } })
  useModal({ component: ModalConfirm, attrs: reactive({ title: 'Hello', count: 1 }) })
  defineModal({ component: ModalConfirm, attrs: { title }, props: { count: 1 } })
}

export function rejectsARequiredPropGivenNowhere() {
  // @ts-expect-error count is missing
  useModal({ component: ModalConfirm, attrs: { title: 'Hello' } })
  // @ts-expect-error title and count are missing
  useModal({ component: ModalConfirm, attrs: { class: 'z-50' } })
  // @ts-expect-error title and count are missing
  useModal({ component: ModalConfirm })
  // @ts-expect-error count is missing
  defineModal({ component: ModalConfirm, attrs: { title } })
}

export function stillChecksValuesNamesAndListeners() {
  // @ts-expect-error title is a string
  useModal({ component: ModalConfirm, attrs: { title: 1, count: 1 } })
  // @ts-expect-error title is a string
  useModal({ component: ModalConfirm, attrs: { title: ref(1), count: 1 } })
  // @ts-expect-error ModalConfirm has no subtitle prop
  useModal({ component: ModalConfirm, attrs: { title: 'Hello', count: 1, subtitle: 'x' } })
  // @ts-expect-error confirm sends a number
  useModal({ component: ModalConfirm, attrs: { title: 'Hello', count: 1, onConfirm: (_value: string) => {} } })
}

export function keepsTheDefaultVueFinalModalOptional() {
  useModal({})
  useModal({ attrs: { clickToClose: false, contentClass: 'confirm', onClosed: () => {} } })
  useModal({ attrs: { clickToClose: ref(false) }, slots: { default: 'Hello' } })
  // @ts-expect-error clickToClose is a boolean
  useModal({ attrs: { clickToClose: 'no' } })
}

export function takesWhatGoesToTheRoot() {
  useModal({ attrs: { 'aria-label': 'Opening hours', 'clickToClose': false } })
  useModal({ component: ModalConfirm, attrs: { 'title': 'Hello', 'count': 1, 'id': 'confirm', 'aria-describedby': ref('text'), 'data-testid': 'confirm', 'onClick': () => {} } })
  useModal({ component: ModalConfirm, attrs: { 'aria-label': 'Hello' }, props: { title: 'Hello', count: 1 } })
  defineModal({ component: ModalConfirm, attrs: { 'title': 'Hello', 'count': 1, 'aria-label': 'Hello' } })
  useModal(defineModal({ component: ModalConfirm, attrs: { 'aria-label': 'Hello' }, props: { title: 'Hello', count: 1 } }))
  // @ts-expect-error count is missing
  useModal({ component: ModalConfirm, attrs: { 'title': 'Hello', 'aria-label': 'Hello' } })
  // @ts-expect-error a label is a text
  useModal({ attrs: { 'aria-label': { text: 'Hello' } } })
  // @ts-expect-error ModalPlain has no title prop, and a tooltip over the whole modal is not meant
  useModal({ component: ModalPlain, attrs: { title: 'Hello' } })
  // @ts-expect-error there is no such attribute
  useModal({ attrs: { arialabel: 'Hello' } })
}

export function takesTheSameInOptionsWrittenByHand() {
  const options: UseModalOptions<typeof ModalConfirm> = { component: ModalConfirm, attrs: { 'title': 'Hello', 'count': 1, 'aria-label': 'Hello' } }
  createModalsProvider().useModal(options)
  useModal(options)
}

/** Nothing infers the names here: that any listener is taken must not hide those that are declared. */
export function knowsTheListenersInOptionsWrittenByHand() {
  const options: UseModalOptions<typeof ModalConfirm>[] = [
    { component: ModalConfirm, attrs: { title: 'Hello', count: 1, onConfirm: value => value.toFixed(), onClick: event => event.clientX } },
    // @ts-expect-error confirm sends a number
    { component: ModalConfirm, attrs: { title: 'Hello', count: 1, onConfirm: (_value: string) => {} } },
  ]
  const templates: ModalTemplate<typeof VueFinalModal>[] = [
    { component: VueFinalModal, attrs: { onBeforeClose: event => event.stop() } },
    // @ts-expect-error a listener is a function
    { component: VueFinalModal, attrs: { onBeforeClose: 5 } },
  ]
  createModalsProvider().useModal({ component: ModalConfirm, attrs: { title: 'Hello', count: 1, onConfirm: value => value.toFixed() } })
  // @ts-expect-error confirm sends a number
  createModalsProvider().useModal({ component: ModalConfirm, attrs: { title: 'Hello', count: 1, onConfirm: (_value: string) => {} } })
  return { options, templates }
}

export function knowsTheListenersOfTheBrowser() {
  useModal({ attrs: { onClick: event => event.clientX } })
  // @ts-expect-error a listener is a function
  useModal({ attrs: { onClick: 5 } })
  // @ts-expect-error Vue calls no listener with a small letter after "on"
  useModal({ attrs: { onclick: () => {} } })
}

/** What is no literal has the widened types of its values, such as `string` for `'polite'`. */
export function takesAnyTextNumberOrListenerForWhatIsNoProp() {
  useModal({ component: ModalConfirm, attrs: () => ({ 'title': 'Hello', 'count': 1, 'id': 1, 'aria-modal': 'true', 'aria-label': null }) })
  useModal({ component: ModalConfirm, attrs: computed(() => ({ 'title': 'Hello', 'count': 1, 'aria-live': 'polite' })) })
  useModal({ component: ModalConfirm, attrs: () => ({ title: 'Hello', count: 1, onChange: (_value: string) => {} }) })
}

/** What it emits goes to the modal that it renders, unless the component declares it. */
export function takesTheListenersOfTheModalInAComponent() {
  useModal({ component: ModalConfirm, attrs: { title: 'Hello', count: 1, onClosed: () => {}, onBeforeClose: (event: { stop: () => void }) => event.stop() } })
}

export function takesAnyNameForAComponentWithoutTypes() {
  /** What an app has: the import of a JavaScript module below is an error here, whose type is not checked at all. */
  const untyped = {} as { any: any, shim: DefineComponent<object, object, any> }
  useModal({ component: untyped.any, attrs: { title: 1, theme: 'dark', onConfirm: (_value: number) => {} } })
  useModal({ component: untyped.shim, attrs: { title: 1, theme: 'dark', onConfirm: (_value: number) => {} } })
  useModal({ component: untyped.shim, attrs: () => ({ 'title': 1, 'theme': 'dark', 'aria-label': 'Hello' }) })
}

export function keepsPropsOptionalForAnUntypedComponent() {
  useModal({ component: Untyped, attrs: { value: 1 } })
  useModal({ slots: { default: useModalSlot({ component: Untyped, attrs: { value: 1, theme: 'dark' } }) } })
  defineModal({ component: Untyped })
}

export async function typesTheResultsAndTheStatus() {
  const modal = useModal({ component: ModalConfirm, attrs: { title: 'Hello', count: 1 } })
  const opened: ModalOpenResult = await modal.open()
  const closed: ModalCloseResult = await modal.close()
  // @ts-expect-error open() never resolves with closed
  const comparedToClosed = await modal.open() === 'closed'
  const status: ModalStatus = modal.status.value
  // @ts-expect-error the status is read-only
  modal.status.value = 'opened'

  const vfm = useVfm()
  const toggledOpen: undefined | Promise<ModalOpenResult> = vfm.toggle('id', true)
  const toggledClosed: undefined | Promise<ModalCloseResult> = vfm.toggle('id', false)
  // @ts-expect-error toggle(true) resolves with an open result
  const wrongToggle: undefined | Promise<ModalCloseResult> = vfm.toggle('id', true)
  const vfmStatus: ModalStatus | undefined = vfm.get('id')?.value.status.value
  return [opened, closed, comparedToClosed, status, toggledOpen, toggledClosed, wrongToggle, vfmStatus]
}

export function takesAComponentAFunctionIsGenericOver<T extends Component>(component: T, attrs?: ComponentProps<T>) {
  useModal({ defaultModelValue: true, component, attrs })
  useModal({ component, attrs: () => ({ ...attrs }) })
  useModal({ slots: { default: useModalSlot({ component, attrs }) } })
  defineModal({ component, attrs })
}
