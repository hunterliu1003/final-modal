import { useModal } from '@final-modal/react'

export default function ReactOpener() {
  const { open } = useModal({
    props: { 'className': 'center', 'contentClassName': 'card', 'aria-label': 'from React', 'children': <button type="button">OK</button> },
  })

  return <button type="button" onClick={() => void open()}>Open from React</button>
}
