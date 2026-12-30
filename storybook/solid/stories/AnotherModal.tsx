import type { FinalModalProps } from '@final-modal/solid'
import { FinalModal, useModals } from '@final-modal/solid'
import { createSignal, omit, Show } from 'solid-js'
import { overlays } from '../../shared/texts'

/** Each one opens the next, up to the `last`. */
export function AnotherModal(props: FinalModalProps & { level?: number, last?: number }) {
  const { closeAll } = useModals()
  const [open, setOpen] = createSignal(false)
  const options = omit(props, 'level', 'last')
  const level = () => props.level ?? 2
  const last = () => props.last ?? 2
  const overlayBehavior = () => level() < last() ? 'persist' : 'auto'

  return (
    <>
      <button type="button" class="button button--primary" onClick={() => setOpen(true)}>Open another</button>
      <FinalModal
        {...options}
        open={open()}
        onOpenChange={(open) => {
          setOpen(open)
          props.onOpenChange?.(open)
        }}
        overlayBehavior={overlayBehavior()}
        contentStyle={{ '--level': level() }}
        class="modal"
        aria-labelledby={`modal-title-${level()}`}
      >
        {({ close }) => (
          <>
            <h2 id={`modal-title-${level()}`} class="modal__title">{`Modal ${level()}`}</h2>
            <p class="modal__text">{overlays[overlayBehavior()]}</p>
            <div class="modal__buttons">
              <Show when={level() < last()}>
                <AnotherModal {...options} level={level() + 1} last={last()} />
              </Show>
              <Show when={level() > 2 && level() === last()}>
                <button type="button" class="button button--primary" onClick={() => closeAll()}>Close all</button>
              </Show>
              <button type="button" class="button" onClick={() => close()}>Close</button>
            </div>
          </>
        )}
      </FinalModal>
    </>
  )
}
