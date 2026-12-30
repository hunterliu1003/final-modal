import { ModalsContainer, useModal } from '@final-modal/solid'
import { createSignal } from 'solid-js'
import { ConfirmModal } from './ConfirmModal'
import { PageBehind } from './PageBehind'

export function ConfirmPage() {
  const [answer, setAnswer] = createSignal('none')

  const { open, close } = useModal({
    component: ConfirmModal,
    defaultOpen: true,
    props: {
      onAnswer(given) {
        setAnswer(given)
        void close()
      },
    },
  })

  return (
    <>
      <PageBehind onOpen={open}>{`Your answer: ${answer()}`}</PageBehind>
      <ModalsContainer />
    </>
  )
}
