import type { FinalModalProps } from '@final-modal/solid'
import type { JSX } from '@solidjs/web'
import { FinalModal } from '@final-modal/solid'
import { createSignal, omit } from 'solid-js'
import { texts } from '../../shared/texts'
import { PageBehind } from './PageBehind'

export interface ModalPageProps extends FinalModalProps {
  name: string
  status?: string
  buttons?: JSX.Element
}

export function ModalPage(props: ModalPageProps) {
  const [open, setOpen] = createSignal(true)

  return (
    <>
      <PageBehind onOpen={() => setOpen(true)}>{props.status}</PageBehind>
      <FinalModal
        {...omit(props, 'name', 'status', 'buttons')}
        open={open()}
        onOpenChange={(open) => {
          setOpen(open)
          props.onOpenChange?.(open)
        }}
        class="modal"
        aria-labelledby="modal-title"
      >
        {({ close }) => (
          <>
            <h2 id="modal-title" class="modal__title">{props.name}</h2>
            <p class="modal__text">{props.status ?? texts[props.name]}</p>
            <label class="modal__field">
              Note
              <input />
            </label>
            <div class="modal__buttons">
              {props.buttons}
              <button type="button" class="button" onClick={() => close()}>Close</button>
            </div>
          </>
        )}
      </FinalModal>
    </>
  )
}
