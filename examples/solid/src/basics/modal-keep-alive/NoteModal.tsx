import { FinalModal } from '@final-modal/solid'
import { createUniqueId } from 'solid-js'
import './note.css'

export function NoteModal(props: { onSend: (note: string) => void }) {
  const id = createUniqueId()
  let field!: HTMLTextAreaElement

  function submit(event: SubmitEvent) {
    event.preventDefault()
    props.onSend(field.value)
  }

  return (
    <FinalModal
      class="note"
      overlayClass="note__overlay"
      contentClass="note__content"
      overlayTransition="note"
      contentTransition="note"
      focusTrap={{ initialFocus: () => field }}
      aria-labelledby={id}
    >
      {({ close }) => (
        <form onSubmit={submit}>
          <h2 id={id}>A note to the museum</h2>
          <label class="field">
            <span>What did you like, and what not?</span>
            <textarea ref={field} required />
          </label>
          <div class="note__buttons">
            <button type="button" class="button" onClick={close}>Later</button>
            <button type="submit" class="button button--primary">Send</button>
          </div>
        </form>
      )}
    </FinalModal>
  )
}
