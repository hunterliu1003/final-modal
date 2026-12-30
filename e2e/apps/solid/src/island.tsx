import { FinalDialog, FinalModal, useModals } from '@final-modal/solid'
import { render } from '@solidjs/web'
import { createSignal, For } from 'solid-js'
import { answer, ask, NAMES } from '../../../mixed/island'

function Buttons() {
  return <For each={NAMES}>{name => <button onClick={() => ask(name)}>{name}</button>}</For>
}

function Island() {
  const modals = useModals()
  const [modal, setModal] = createSignal(false)
  const [dialog, setDialog] = createSignal(false)
  answer({
    'solid': () => setModal(true),
    'solid-dialog': () => setDialog(true),
    'close all of solid': () => modals.closeAll(),
  })
  return (
    <>
      <FinalModal open={modal()} onOpenChange={setModal} class="center" contentClass="box" aria-label="solid"><Buttons /></FinalModal>
      <FinalDialog open={dialog()} onOpenChange={setDialog} aria-label="solid-dialog"><Buttons /></FinalDialog>
    </>
  )
}

render(() => <Island />, document.getElementById('solid')!)
