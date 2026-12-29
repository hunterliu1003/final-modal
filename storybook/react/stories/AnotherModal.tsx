import type { FinalModalProps } from '@final-modal/react'
import type { CSSProperties } from 'react'
import { FinalModal, useModals } from '@final-modal/react'
import { useState } from 'react'
import { overlays } from '../../shared/texts'

/** Each one opens the next, up to the `last`. */
export function AnotherModal({ level = 2, last = 2, ...props }: FinalModalProps & { level?: number, last?: number }) {
  const { closeAll } = useModals()
  const [open, setOpen] = useState(false)
  const overlayBehavior = level < last ? 'persist' : 'auto'

  return (
    <>
      <button type="button" className="button button--primary" onClick={() => setOpen(true)}>Open another</button>
      <FinalModal
        {...props}
        open={open}
        onOpenChange={(open) => {
          setOpen(open)
          props.onOpenChange?.(open)
        }}
        overlayBehavior={overlayBehavior}
        contentStyle={{ '--level': level } as CSSProperties}
        className="modal"
        aria-labelledby={`modal-title-${level}`}
      >
        {({ close }) => (
          <>
            <h2 id={`modal-title-${level}`} className="modal__title">{`Modal ${level}`}</h2>
            <p className="modal__text">{overlays[overlayBehavior]}</p>
            <div className="modal__buttons">
              {level < last && <AnotherModal {...props} level={level + 1} last={last} />}
              {level > 2 && level === last && <button type="button" className="button button--primary" onClick={closeAll}>Close all</button>}
              <button type="button" className="button" onClick={close}>Close</button>
            </div>
          </>
        )}
      </FinalModal>
    </>
  )
}
