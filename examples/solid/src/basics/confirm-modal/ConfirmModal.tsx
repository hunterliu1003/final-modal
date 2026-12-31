import type { ModalLifecycleProps } from '@final-modal/solid'
import { FinalModal } from '@final-modal/solid'
import { createUniqueId, omit } from 'solid-js'
import './confirm-modal.css'

export interface Question {
  title: string
  text: string
  /** What the two buttons do, in a word or two. */
  yes: string
  no: string
  danger?: boolean
}

interface ConfirmModalProps extends Question, ModalLifecycleProps {
  onConfirm: () => void
}

export function ConfirmModal(props: ConfirmModalProps) {
  const rest = omit(props, 'title', 'text', 'yes', 'no', 'danger', 'onConfirm')
  const id = createUniqueId()
  /** Set by a function: with `ref={harmless}`, Solid keeps the button of last time in memory, and the modal around it. */
  let harmless!: HTMLButtonElement

  return (
    <FinalModal
      {...rest}
      class="confirm"
      overlayClass="confirm__overlay"
      contentClass="confirm__content"
      overlayTransition="confirm"
      contentTransition="confirm"
      focusTrap={{ initialFocus: () => harmless.focus({ preventScroll: true }) }}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
    >
      {({ close }) => (
        <>
          <h2 id={`${id}-title`}>{props.title}</h2>
          <p id={`${id}-text`}>{props.text}</p>
          <div class="confirm__buttons">
            <button ref={(button) => { harmless = button }} type="button" class="button" onClick={close}>{props.no}</button>
            <button type="button" class={['button', props.danger ? 'confirm__danger' : 'button--primary']} onClick={() => props.onConfirm()}>{props.yes}</button>
          </div>
        </>
      )}
    </FinalModal>
  )
}
