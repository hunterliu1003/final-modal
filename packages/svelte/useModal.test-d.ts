import type { Component } from 'svelte'
import type { UseModalReturn } from './src/index.js'
import { FinalModal, useModal } from './src/index.js'

interface Work { title: string }
type Size = { size: 'custom', width: number } | { size: 'small' }

declare const WorkModal: Component<{ work: Work, onAdd?: (work: Work) => void, note?: string }>
declare const SizedModal: Component<{ title: string } & Size>
declare const Hello: Component

const work: Work = { title: 'Irises' }

/** What the options leave out is up to `open()`. */
const { open } = useModal({ component: WorkModal, keepMounted: true })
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

/** So it is with a function, and with getters. */
const latest = useModal({ component: WorkModal, props: () => ({ work, onAdd: added => added.title }) })
latest.open()
const part = useModal({ component: WorkModal, props: () => ({ note: 'New' }) })
part.open({ work })
// @ts-expect-error work is missing
part.open()
const live = useModal({
  component: WorkModal,
  props: {
    get work() {
      return work
    },
  },
})
live.open()

// @ts-expect-error there is no such prop
useModal({ component: WorkModal, props: { work, notes: 'New' } })
// @ts-expect-error there is no such prop
useModal({ component: WorkModal, props: { notes: 'New' } })
// @ts-expect-error work is no string
useModal({ component: WorkModal, props: { work: 'Irises' } })
// @ts-expect-error work is no string
useModal({ component: WorkModal, props: () => ({ work: 'Irises' }) })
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
useModal().open({ contentClass: 'card', onOpenChange: open => open.valueOf() })
useModal({ props: { contentClass: ['card'], background: 'interactive', onBeforeOpen: event => event.stop() } }).open()
// @ts-expect-error there is no such prop
useModal({ props: { contentClas: 'card', background: 'interactive' } })

useModal({ component: Hello }).open()
// @ts-expect-error it takes no props
useModal({ component: Hello, props: { title: 'Hello' } })

/** Props that depend on each other. */
const sized = useModal({ component: SizedModal, props: { title: 'Size' } })
sized.open({ size: 'small' })
sized.open({ size: 'custom', width: 200 })
// @ts-expect-error a custom size takes a width
sized.open({ size: 'custom' })

useModal({ defaultOpen: true })
useModal({ component: WorkModal, props: { work }, defaultOpen: true })
useModal({ component: WorkModal, props: () => ({ work }), defaultOpen: true })
// @ts-expect-error it cannot open right away without a work
useModal({ component: WorkModal, defaultOpen: true })
// @ts-expect-error work may be missing
useModal({ component: WorkModal, props: { work: maybe }, defaultOpen: true })

export const ready: UseModalReturn<typeof WorkModal> = useModal({ component: WorkModal, props: { work } })
// @ts-expect-error whoever gets it may call open() without a work
export const incomplete: UseModalReturn<typeof WorkModal> = useModal({ component: WorkModal })
