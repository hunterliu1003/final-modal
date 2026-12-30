import type { ModalLifecycleProps } from '@final-modal/react'
import type { CSSProperties, MouseEvent, ReactNode } from 'react'
import { FinalModal } from '@final-modal/react'
import { useEffect, useId, useRef, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { autoHeight } from '../../lib/auto-height'
import { showField } from '../../lib/show-field'
import { followKeyboard } from './keyboard'
import './steps-dialog.css'

interface StepsDialogProps extends ModalLifecycleProps {
  /** Names the dialog. */
  title: string
  /** The last one is the end: it is not counted, and nothing goes back from it. */
  steps: { heading: string, content: ReactNode }[]
  step: number
  onStepChange: (step: number) => void
  onNext: () => void
  /** What the button that goes on says. */
  action: string
  summary: ReactNode
}

/** Where it is a sheet, it can be swiped away. The styles change at the same width. */
const sheet = () => window.matchMedia('(max-width: 40rem)')

function watchSheet(onChange: () => void) {
  const query = sheet()
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

/** Not inline: React would run a new function with every render. */
const fitBox = (panels: HTMLDivElement) => autoHeight(panels.parentElement!, panels)

export function StepsDialog({ title, steps, step, onStepChange, onNext, action, summary, ...props }: StepsDialogProps) {
  const id = useId()
  const isSheet = useSyncExternalStore(watchSheet, () => sheet().matches, () => false)
  useEffect(() => {
    const mounted = new AbortController()
    followKeyboard(mounted.signal)
    return () => mounted.abort()
  }, [])

  const count = steps.length - 1
  const ended = step === count

  const heading = useRef<HTMLHeadingElement>(null)
  const movedAt = useRef(0)
  useEffect(() => {
    movedAt.current = performance.now()
    /** Not while the sheet still comes in from below: Safari would scroll the page around a frame to it. */
    heading.current?.focus({ preventScroll: heading.current.getBoundingClientRect().top > window.innerHeight })
  }, [step])

  /** The second press of a double one was meant for the step before, not for what lies under the finger now. A key has no `detail`. */
  function dropSecondPress(event: MouseEvent) {
    if (event.detail && performance.now() - movedAt.current < 300) {
      event.preventDefault()
      event.stopPropagation()
    }
  }

  /** Goes on, or to the first field in which the step found something wrong. */
  function goOn(form: HTMLFormElement) {
    const { current: before } = heading
    flushSync(onNext)
    if (heading.current === before)
      form.querySelector<HTMLElement>('[data-place="here"] :is(input[aria-invalid="true"], [aria-invalid="true"] input:enabled)')?.focus()
  }

  return (
    <FinalModal
      {...props}
      className="steps"
      overlayClassName="steps__overlay"
      contentClassName="steps__content"
      overlayTransition="steps-overlay"
      contentTransition="steps"
      overlayBehavior="persist"
      swipeToClose={isSheet ? 'down' : 'none'}
      focusTrap={{ initialFocus: () => heading.current! }}
      aria-label={title}
    >
      {({ close }) => (
        <form
          noValidate
          onClickCapture={dropSecondPress}
          onSubmit={(event) => {
            event.preventDefault()
            if (ended)
              close()
            else
              goOn(event.currentTarget)
          }}
          onFocus={showField}
        >
          <div className="steps__bar">
            {step > 0 && !ended && (
              <button type="button" className="icon-button steps__back" aria-label="Back" onClick={() => onStepChange(step - 1)}>
                <i className="icon icon--chevron-left" />
              </button>
            )}
            {!ended && (
              <span id={`${id}-count`} className="steps__count" style={{ '--progress': (step + 1) / count } as CSSProperties}>
                {`Step ${step + 1} of ${count}`}
              </span>
            )}
            <button type="button" className="icon-button steps__close" aria-label="Close" onClick={close}>
              <i className="icon icon--x" />
            </button>
          </div>

          <div className="steps__box">
            <div ref={fitBox} className="steps__panels">
              {steps.map((panel, index) => (
                <div
                  key={index}
                  className="steps__panel"
                  data-place={index < step ? 'before' : index > step ? 'after' : 'here'}
                  inert={index !== step}
                >
                  <h2 ref={index === step ? heading : undefined} tabIndex={-1} aria-describedby={`${id}-count`}>{panel.heading}</h2>
                  {panel.content}
                </div>
              ))}
            </div>
          </div>

          <div className="steps__foot">
            <output className="steps__summary">{summary}</output>
            <button className="button button--primary">{action}</button>
          </div>
        </form>
      )}
    </FinalModal>
  )
}
