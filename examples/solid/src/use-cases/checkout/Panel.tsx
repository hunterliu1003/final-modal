import type { ModalLifecycleProps, StoppableEvent } from '@final-modal/solid'
import type { JSX } from '@solidjs/web'
import { FinalModal, useModals } from '@final-modal/solid'
import { createMemo, createSignal, createUniqueId, omit, Show } from 'solid-js'
import { nudge } from './motion'
import './panel.css'

interface PanelProps extends ModalLifecycleProps {
  title: string
  /** What a screen reader says as soon as it changes. */
  status?: string
  /** Meanwhile nothing closes the panel. */
  busy?: boolean
  footer?: JSX.Element
  children: JSX.Element
}

export function Panel(props: PanelProps) {
  const rest = omit(props, 'title', 'status', 'busy', 'footer', 'children')
  const id = createUniqueId()
  let header!: HTMLDivElement

  const { opened } = useModals()
  /** How many panels lie on top of this one. One that leaves does not count any more, and keeps its own place in the stack. */
  const above = createMemo<number>((before = 0) => {
    /** When all of them close, one with an `open` of its own leaves a moment after the others, and would first step forward. */
    if (props.open === false)
      return before
    const staying = opened().filter(({ status }) => status !== 'closing')
    const index = staying.findIndex(({ modalId }) => modalId === id)
    return index < 0 ? before : staying.length - 1 - index
  })

  /** To close it while it was busy. Each is a new object, which has the status read again. */
  const [attempt, setAttempt] = createSignal({})

  function onBeforeClose(event: StoppableEvent) {
    if (!props.busy) {
      props.onBeforeClose?.(event)
      return
    }
    event.stop()
    setAttempt({})
    nudge(header.parentElement!)
  }

  return (
    <FinalModal
      {...rest}
      modalId={id}
      class="panel"
      overlayClass="panel__overlay"
      contentClass="panel__content"
      contentStyle={{ '--above': above() }}
      overlayTransition="panel-overlay"
      contentTransition="panel"
      overlayBehavior="persist"
      swipeToClose="right"
      onBeforeClose={onBeforeClose}
      aria-labelledby={`${id}-title`}
    >
      {({ close }) => (
        <>
          <div ref={header} class="panel__header">
            <h2 id={`${id}-title`}>{props.title}</h2>
            <button type="button" class="icon-button" aria-label="Close" onClick={close}>
              <i class="icon icon--x" />
            </button>
          </div>
          <div class="panel__body">{props.children}</div>
          {/** Read only once: `props.footer` makes new elements each time. */}
          <Show when={props.footer}>
            {footer => <div class="panel__footer">{footer()}</div>}
          </Show>
          <p class="visually-hidden" role="status">
            <Show when={attempt()} keyed>
              <span>{props.status}</span>
            </Show>
          </p>
        </>
      )}
    </FinalModal>
  )
}
