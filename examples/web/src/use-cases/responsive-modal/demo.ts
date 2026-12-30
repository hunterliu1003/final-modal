import type { FinalModalElement } from '@final-modal/web'
import html from './demo.html?raw'
import { makeResponsiveModal } from './responsive-modal'
import { makeSaveWork } from './save-work'
import saveHtml from './save-work.html?raw'
import { makeShareWork } from './share-work'
import shareHtml from './share-work.html?raw'
import storyHtml from './work-story.html?raw'
import './demo.css'

document.getElementById('app')!.innerHTML = html + shareHtml + saveHtml + storyHtml

const share = document.querySelector<FinalModalElement>('#share')!
const save = document.querySelector<FinalModalElement>('#save')!
const [saveIcon, saveLabel] = document.querySelectorAll('.artwork__actions [commandfor="save"] > *')

document.querySelectorAll<FinalModalElement>('.responsive-modal').forEach(makeResponsiveModal)
makeShareWork(share)
makeSaveWork(save, {
  onChange(saved) {
    saveIcon.className = `icon icon--${saved ? 'bookmark-check' : 'bookmark'}`
    saveLabel.textContent = saved ? 'Saved' : 'Save'
  },
})
