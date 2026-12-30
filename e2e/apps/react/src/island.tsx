import { FinalDialog, FinalModal, modals } from '@final-modal/react'
import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { answer, ask, NAMES } from '../../../mixed/island'

function Buttons() {
  return NAMES.map(name => <button key={name} onClick={() => ask(name)}>{name}</button>)
}

function Island() {
  const [modal, setModal] = useState(false)
  const [dialog, setDialog] = useState(false)
  useEffect(() => answer({
    'react': () => setModal(true),
    'react-dialog': () => setDialog(true),
    'close all of react': () => modals.closeAll(),
  }), [])
  return (
    <>
      <FinalModal open={modal} onOpenChange={setModal} className="center" contentClassName="box" aria-label="react"><Buttons /></FinalModal>
      <FinalDialog open={dialog} onOpenChange={setDialog} aria-label="react-dialog"><Buttons /></FinalDialog>
    </>
  )
}

createRoot(document.getElementById('react')!).render(<Island />)
