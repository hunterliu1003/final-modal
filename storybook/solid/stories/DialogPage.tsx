import type { FinalDialogProps } from '@final-modal/solid'
import type { JSX } from '@solidjs/web'
import { FinalDialog } from '@final-modal/solid'
import { createSignal, omit } from 'solid-js'
import { texts } from '../../shared/texts'
import { PageBehind } from './PageBehind'

export function DialogPage(props: FinalDialogProps & { name: string, buttons?: JSX.Element }) {
  const [open, setOpen] = createSignal(true)

  return (
    <>
      <PageBehind onOpen={() => setOpen(true)} />
      <FinalDialog
        {...omit(props, 'name', 'buttons')}
        open={open()}
        onOpenChange={(open) => {
          setOpen(open)
          props.onOpenChange?.(open)
        }}
        class="card"
        aria-labelledby="dialog-title"
      >
        {({ close }) => (
          <>
            <h2 id="dialog-title" class="modal__title">{props.name}</h2>
            <p class="modal__text">{texts[props.name]}</p>
            <div class="modal__buttons">
              {props.buttons}
              <button type="button" class="button" onClick={() => close()}>Close</button>
            </div>
          </>
        )}
      </FinalDialog>
    </>
  )
}
