import { useModals } from '@final-modal/react'

export function CancelButton() {
  const { open } = useModals()

  return <button type="button" className="button" onClick={() => open('cancel-visit')}>Cancel visit</button>
}
