import { createModal } from '@final-modal/react'
import { artwork } from './art'
import WorkModal from './components/WorkModal'
import { toggleInVisit, visit } from './visit'

const modal = createModal({ component: WorkModal })

/** For the page and for the island of Vue alike. */
export function openWork(slug: string) {
  return modal.open({
    work: artwork(slug),
    isInVisit: visit.value.includes(slug),
    onToggle: () => toggleInVisit(slug),
  })
}
