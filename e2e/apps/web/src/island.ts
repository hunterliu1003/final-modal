import type { FinalDialogElement } from '@final-modal/web'
import { createModal, modals } from '@final-modal/web'
import { answer, ask, NAMES } from '../../../mixed/island'
import '@final-modal/web/define'

function buttons() {
  return NAMES.map((name) => {
    const button = document.createElement('button')
    button.textContent = name
    button.addEventListener('click', () => ask(name))
    return button
  })
}

const box = document.createElement('div')
box.className = 'box'
box.append(...buttons())
/** Not one that is written on the page: that stays where it is, and could not open on top of a native dialog. */
const modal = createModal({ content: box, attributes: { 'class': 'center', 'aria-label': 'web' } })

const island = document.getElementById('web')!
island.innerHTML = '<final-dialog><dialog aria-label="web-dialog"></dialog></final-dialog>'
const dialog = island.querySelector<FinalDialogElement>('final-dialog')!
dialog.querySelector('dialog')!.append(...buttons())

answer({
  'web': () => modal.open(),
  'web-dialog': () => dialog.show(),
  'close all of web': () => modals.closeAll(),
})
