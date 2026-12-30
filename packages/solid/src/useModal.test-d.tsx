import type { UseModalReturn } from './index'
import { FinalModal, useModal } from './index'

interface Work { title: string }

function WorkModal(props: { work: Work, onAdd?: (work: Work) => void, note?: string }) {
  return <FinalModal aria-label={props.work.title}><button onClick={() => props.onAdd?.(props.work)}>Add</button></FinalModal>
}

type Size = { size: 'custom', width: number } | { size: 'small' }
function SizedModal(_props: { title: string } & Size) {
  return <FinalModal />
}

function ListModal<T>(props: { items: T[], onPick: (item: T) => void }) {
  return <FinalModal>{props.items.length}</FinalModal>
}

const work: Work = { title: 'Irises' }

/** What the options leave out is up to `open()`. */
const { open } = useModal({ component: WorkModal })
open({ work })
open({ work, note: 'New', onAdd: added => added.title })
// @ts-expect-error work is missing
open()
// @ts-expect-error work is missing
open({ note: 'New' })
// @ts-expect-error there is no such prop
open({ work, notes: 'New' })
// @ts-expect-error work is no string
open({ work: 'Irises' })

/** What they have may be left out, or replaced. */
const given = useModal({ component: WorkModal, props: { work, onAdd: added => added.title } })
given.open()
given.open({ work, note: 'New' })
// @ts-expect-error there is no such prop
given.open({ notes: 'New' })

/** They may change: through a getter, or a function that gives them all. */
useModal({
  component: WorkModal,
  props: {
    get work() {
      return work
    },
  },
}).open()
useModal({ component: WorkModal, props: () => ({ work, onAdd: added => added.title }) }).open()
const partly = useModal({ component: WorkModal, props: () => ({ note: 'New' }) })
partly.open({ work })
// @ts-expect-error work is missing
partly.open()
// @ts-expect-error work is no string
useModal({ component: WorkModal, props: () => ({ work: 'Irises' }) })

// @ts-expect-error there is no such prop
useModal({ component: WorkModal, props: { work, notes: 'New' } })
// @ts-expect-error there is no such prop
useModal({ component: WorkModal, props: { notes: 'New' } })
// @ts-expect-error work is no string
useModal({ component: WorkModal, props: { work: 'Irises' } })
// @ts-expect-error its open state is up to open() and close()
useModal({ component: FinalModal, props: { open: true } })

/** One that may be missing is not given. */
declare const maybe: Work | undefined
// @ts-expect-error work may be missing
useModal({ component: WorkModal, props: { work: maybe } })
// @ts-expect-error work may be missing
useModal({ component: WorkModal, props: () => ({ work: maybe }) })
useModal({ component: WorkModal, props: { work, note: undefined } }).open({ note: undefined })

/** Without a component it is FinalModal, which requires nothing. */
useModal().open()
useModal().open({ children: 'Hello', onOpenChange: open => open.valueOf() })
useModal({ props: { children: 'Hello', background: 'interactive', onBeforeOpen: event => event.stop() } }).open()
useModal({ props: { children: ({ close }) => <button onClick={close}>Close</button> } }).open()
// @ts-expect-error there is no such prop
useModal({ props: { clildren: 'Hello', background: 'interactive' } })

const Hello = () => <FinalModal>Hello</FinalModal>
useModal({ component: Hello }).open()
// @ts-expect-error it takes no props
useModal({ component: Hello, props: { title: 'Hello' } })

/** Props that depend on each other. */
const sized = useModal({ component: SizedModal, props: { title: 'Size' } })
sized.open({ size: 'small' })
sized.open({ size: 'custom', width: 200 })
// @ts-expect-error a custom size takes a width
sized.open({ size: 'custom' })

/** One with a type parameter gets `unknown` for it. */
useModal({ component: ListModal, props: { items: [work], onPick: item => item } }).open()
useModal({ component: ListModal<Work>, props: { items: [work], onPick: item => item.title } }).open()

/** Only one that has all it requires can open right away. */
useModal({ component: WorkModal, props: { work }, defaultOpen: true })
useModal({ component: WorkModal, props: () => ({ work }), defaultOpen: true })
useModal({ defaultOpen: true })
// @ts-expect-error it cannot open right away without a work
useModal({ component: WorkModal, defaultOpen: true })

const ready: UseModalReturn<typeof WorkModal> = given
// @ts-expect-error whoever gets it may call open() without a work
const incomplete: UseModalReturn<typeof WorkModal> = useModal({ component: WorkModal })

export const button = <button onClick={() => ready.open()}>{incomplete.status()}</button>
