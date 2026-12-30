import { useModals } from '@final-modal/solid'

export function CancelButton() {
  const modals = useModals()

  return <button type="button" class="button" onClick={() => modals.open('cancel-visit')}>Cancel visit</button>
}
