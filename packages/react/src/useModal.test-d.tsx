import type { UseModalReturn } from './index'
import { createModal, FinalModal, useModal } from './index'

interface Work { title: string }

function WorkModal({ work, onAdd }: { work: Work, onAdd?: (work: Work) => void, note?: string }) {
  return <FinalModal aria-label={work.title}><button onClick={() => onAdd?.(work)}>Add</button></FinalModal>
}

type Size = { size: 'custom', width: number } | { size: 'small' }
function SizedModal(_props: { title: string } & Size) {
  return <FinalModal />
}

const work: Work = { title: 'Irises' }

/** What the options leave out is up to `open()`. */
const { open } = createModal({ component: WorkModal })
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
const given = createModal({ component: WorkModal, props: { work, onAdd: added => added.title } })
given.open()
given.open({ work, note: 'New' })
// @ts-expect-error there is no such prop
given.open({ notes: 'New' })

// @ts-expect-error there is no such prop
createModal({ component: WorkModal, props: { work, notes: 'New' } })
// @ts-expect-error there is no such prop
createModal({ component: WorkModal, props: { notes: 'New' } })
// @ts-expect-error work is no string
createModal({ component: WorkModal, props: { work: 'Irises' } })
// @ts-expect-error its open state is up to open() and close()
createModal({ component: FinalModal, props: { open: true } })

/** One that may be missing is not given. */
declare const maybe: Work | undefined
// @ts-expect-error work may be missing
createModal({ component: WorkModal, props: { work: maybe } })
createModal({ component: WorkModal, props: { work, note: undefined } }).open({ note: undefined })

/** Without a component it is FinalModal, which requires nothing. */
createModal().open()
createModal().open({ children: 'Hello', onOpenChange: open => open.valueOf() })
createModal({ props: { children: 'Hello', background: 'interactive', onBeforeOpen: event => event.stop() } }).open()
// @ts-expect-error there is no such prop
createModal({ props: { clildren: 'Hello', background: 'interactive' } })

const Hello = () => <FinalModal>Hello</FinalModal>
createModal({ component: Hello }).open()
// @ts-expect-error it takes no props
createModal({ component: Hello, props: { title: 'Hello' } })

/** Props that depend on each other. */
const sized = createModal({ component: SizedModal, props: { title: 'Size' } })
sized.open({ size: 'small' })
sized.open({ size: 'custom', width: 200 })
// @ts-expect-error a custom size takes a width
sized.open({ size: 'custom' })

export function Page() {
  const details = useModal({ component: WorkModal, keepMounted: true })
  details.open({ work })
  // @ts-expect-error work is missing
  details.open()
  useModal({ component: WorkModal, props: { work }, defaultOpen: true }).open()
  // @ts-expect-error it cannot open right away without a work
  useModal({ component: WorkModal, defaultOpen: true })
  // @ts-expect-error work may be missing
  useModal({ component: WorkModal, props: { work: maybe }, defaultOpen: true })
  useModal({ defaultOpen: true })

  const ready: UseModalReturn<typeof WorkModal> = useModal({ component: WorkModal, props: { work } })
  // @ts-expect-error whoever gets it may call open() without a work
  const incomplete: UseModalReturn<typeof WorkModal> = useModal({ component: WorkModal })
  return <button onClick={() => ready.open()}>{incomplete.status}</button>
}
