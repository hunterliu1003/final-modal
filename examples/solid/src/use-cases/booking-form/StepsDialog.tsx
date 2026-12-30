import type { ModalLifecycleProps } from '@final-modal/solid'
import type { JSX } from '@solidjs/web'
import { FinalModal } from '@final-modal/solid'
import { createEffect, createSignal, createUniqueId, flush, For, omit, onSettled, Show } from 'solid-js'
import { autoHeight } from '../../lib/auto-height'
import { showField } from '../../lib/show-field'
import { followKeyboard } from './keyboard'
import './steps-dialog.css'

interface StepsDialogProps extends ModalLifecycleProps {
  keepMounted: boolean
  /** Names the dialog. */
  title: string
  /** The last one is the end: it is not counted, and nothing goes back from it. */
  steps: { heading: string, content: () => JSX.Element }[]
  step: number
  onStepChange: (step: number) => void
  onNext: () => void
  /** What the button that goes on says. */
  action: string
  summary: JSX.Element
}

export function StepsDialog(props: StepsDialogProps) {
  const rest = omit(props, 'title', 'steps', 'step', 'onStepChange', 'onNext', 'action', 'summary')
  const count = () => props.steps.length - 1
  const ended = () => props.step === count()

  const id = createUniqueId()
  const heading = (step: number) => document.getElementById(`${id}-${step}`)
  let movedAt = 0
  createEffect(() => props.step, (step) => {
    movedAt = performance.now()
    heading(step)?.focus()
  })

  /** The second press of a double one was meant for the step before, not for what lies under the finger now. A key has no `detail`. */
  function dropSecondPress(event: MouseEvent) {
    if (event.detail && performance.now() - movedAt < 300) {
      event.preventDefault()
      event.stopPropagation()
    }
  }

  /** A signal, because the content comes anew each time the dialog opens. */
  const [panels, setPanels] = createSignal<HTMLElement>()
  createEffect(panels, panels => panels && autoHeight(panels.parentElement!, panels))

  /** Goes on, or to the first field in which the step found something wrong. */
  function goOn(form: HTMLFormElement) {
    const from = props.step
    props.onNext()
    flush()
    if (props.step === from)
      form.querySelector<HTMLElement>('[data-place="here"] :is(input[aria-invalid="true"], [aria-invalid="true"] input:enabled)')?.focus()
  }

  /** Where it is a sheet, it can be swiped away. The styles change at the same width. */
  const [isSheet, setIsSheet] = createSignal(false)
  onSettled(() => {
    const mounted = new AbortController()
    const phone = window.matchMedia('(max-width: 40rem)')
    const follow = () => setIsSheet(phone.matches)
    follow()
    phone.addEventListener('change', follow, { signal: mounted.signal })
    followKeyboard(mounted.signal)
    return () => mounted.abort()
  })

  return (
    <FinalModal
      {...rest}
      class="steps"
      overlayClass="steps__overlay"
      contentClass="steps__content"
      overlayTransition="steps-overlay"
      contentTransition="steps"
      overlayBehavior="persist"
      swipeToClose={isSheet() ? 'down' : 'none'}
      focusTrap={{ initialFocus: () => heading(props.step)! }}
      aria-label={props.title}
    >
      {({ close }) => (
        <form
          ref={form => form.addEventListener('click', dropSecondPress, { capture: true })}
          novalidate
          onSubmit={(event) => {
            event.preventDefault()
            if (ended())
              close()
            else
              goOn(event.currentTarget)
          }}
          onFocusIn={showField}
        >
          <div class="steps__bar">
            <Show when={props.step > 0 && !ended()}>
              <button type="button" class="icon-button steps__back" aria-label="Back" onClick={() => props.onStepChange(props.step - 1)}>
                <i class="icon icon--chevron-left" />
              </button>
            </Show>
            <Show when={!ended()}>
              <span id={`${id}-count`} class="steps__count" style={{ '--progress': (props.step + 1) / count() }}>
                {`Step ${props.step + 1} of ${count()}`}
              </span>
            </Show>
            <button type="button" class="icon-button steps__close" aria-label="Close" onClick={close}>
              <i class="icon icon--x" />
            </button>
          </div>

          <div class="steps__box">
            <div ref={setPanels} class="steps__panels">
              <For each={props.steps}>
                {(panel, index) => (
                  <div
                    class="steps__panel"
                    data-place={index() < props.step ? 'before' : index() > props.step ? 'after' : 'here'}
                    inert={index() !== props.step}
                  >
                    <h2 id={`${id}-${index()}`} tabindex="-1" aria-describedby={`${id}-count`}>{panel.heading}</h2>
                    {panel.content()}
                  </div>
                )}
              </For>
            </div>
          </div>

          <div class="steps__foot">
            <output class="steps__summary">{props.summary}</output>
            <button class="button button--primary">{props.action}</button>
          </div>
        </form>
      )}
    </FinalModal>
  )
}
