import type { ModalLifecycleProps } from '@final-modal/solid'
import type { JSX } from '@solidjs/web'
import { FinalModal } from '@final-modal/solid'
import { createSignal, createUniqueId, omit, onSettled, Show } from 'solid-js'
import './responsive-modal.css'

interface ResponsiveModalProps extends ModalLifecycleProps {
  title: string
  description?: string
  footer?: JSX.Element
  children: JSX.Element
}

export function ResponsiveModal(props: ResponsiveModalProps) {
  const rest = omit(props, 'title', 'description', 'footer', 'children')
  const id = createUniqueId()
  let body!: HTMLDivElement

  /** Whether it is a dialog, for what CSS cannot decide. */
  const [isWide, setIsWide] = createSignal(false)
  onSettled(() => {
    const query = matchMedia('(width >= 48rem)')
    const follow = () => setIsWide(query.matches)
    follow()
    query.addEventListener('change', follow)
    return () => query.removeEventListener('change', follow)
  })

  return (
    <FinalModal
      {...rest}
      class="responsive-modal"
      overlayClass="responsive-modal__overlay"
      contentClass="responsive-modal__content"
      overlayTransition="responsive-modal-overlay"
      contentTransition={isWide() ? 'responsive-modal-dialog' : 'responsive-modal-sheet'}
      swipeToClose={isWide() ? 'none' : 'down'}
      focusTrap={{ initialFocus: () => body.focus({ preventScroll: true }) }}
      aria-labelledby={id}
      aria-describedby={props.description && `${id}-description`}
    >
      {({ close }) => (
        <>
          <div class="responsive-modal__header">
            <h2 id={id}>{props.title}</h2>
            <Show when={props.description}>
              <p id={`${id}-description`}>{props.description}</p>
            </Show>
            <button type="button" class="icon-button" aria-label="Close" onClick={close}>
              <i class="icon icon--x" />
            </button>
          </div>
          <div ref={body} class="responsive-modal__body" tabindex="0">{props.children}</div>
          {/** Read only once: `props.footer` makes new elements each time. */}
          <Show when={props.footer}>
            {footer => <div class="responsive-modal__footer">{footer()}</div>}
          </Show>
        </>
      )}
    </FinalModal>
  )
}
