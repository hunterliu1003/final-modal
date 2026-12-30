import type { LayerReport, ModalLayer } from './modal'
import type { AfterRender } from './utils'
import { hasPage } from './dom'

type Phase = 'enter' | 'leave'

/**
 * Runs once the element is in the page. The transition lasts until `done` is called when the hook takes it, until the
 * promise settles when it returns one, and otherwise as long as its CSS.
 */
export type TransitionHook = (element: HTMLElement, done: () => void) => unknown

/** How the content or the overlay enters and leaves: with CSS classes, with hooks that animate the element, or both. */
export interface TransitionOptions {
  /** The prefix of the classes: `fade` stands for `fade-enter-from`, `fade-enter-active`, `fade-enter-to`, and the same with `leave`. */
  name?: string | undefined
  enterFromClass?: string | undefined
  enterActiveClass?: string | undefined
  enterToClass?: string | undefined
  leaveFromClass?: string | undefined
  leaveActiveClass?: string | undefined
  leaveToClass?: string | undefined
  /** How long it lasts in milliseconds, rather than as long as its CSS says. */
  duration?: number | Partial<Record<Phase, number>> | undefined
  onEnter?: TransitionHook | undefined
  onAfterEnter?: ((element: HTMLElement) => void) | undefined
  /** Closed again before it had entered. */
  onEnterCancelled?: ((element: HTMLElement) => void) | undefined
  onLeave?: TransitionHook | undefined
  onAfterLeave?: ((element: HTMLElement) => void) | undefined
  /** Opened again before it had left. */
  onLeaveCancelled?: ((element: HTMLElement) => void) | undefined
}

type BuiltInTransition = 'vfm-fade' | 'vfm-slide-down' | 'vfm-slide-up' | 'vfm-slide-right' | 'vfm-slide-left'

/** The class prefix of a CSS transition, or its options. */
export type ModalTransition = BuiltInTransition | (string & Record<never, never>) | TransitionOptions

export interface LayerState {
  /** On screen: also while it leaves. */
  shown: boolean
  /** The classes of the transition that runs. */
  classes: string
}

/** Lets a modal of a framework without a `<Transition>` of its own run its transitions. */
export interface TransitionHost {
  element: (layer: ModalLayer) => HTMLElement | undefined
  update: (layer: ModalLayer, state: LayerState) => void
  report: Record<ModalLayer, LayerReport>
  afterRender: AfterRender
}

export interface TransitionRunner {
  /** Enters or leaves, if the layer is not heading there already. */
  show: (layer: ModalLayer, shown: boolean) => void
  /** Puts a layer on screen, or takes it away, without a transition. */
  jump: (layer: ModalLayer, shown: boolean) => void
}

export function createTransitions(transitions: Record<ModalLayer, () => ModalTransition | undefined>) {
  return ({ element, update, report, afterRender }: TransitionHost): TransitionRunner => {
    function createLayer(layer: ModalLayer) {
      let heading = false
      let onScreen = false
      /** Bumped by every enter and leave, so an overtaken one does not end. */
      let run = 0
      let cancel: (() => void) | undefined

      function render(state: LayerState) {
        onScreen = state.shown
        update(layer, state)
      }

      function show(shown: boolean) {
        if (shown === heading)
          return
        heading = shown
        const keptLayout = !onScreen && !!element(layer)?.getClientRects().length
        const current = ++run
        cancel?.()
        cancel = undefined

        const transition = transitions[layer]()
        if (!transition) {
          render({ shown, classes: '' })
          return
        }

        const phase = shown ? 'enter' : 'leave'
        const options = typeof transition === 'string' ? { name: transition } : transition
        const [hook, after, cancelled] = shown
          ? [options.onEnter, options.onAfterEnter, options.onEnterCancelled]
          : [options.onLeave, options.onAfterLeave, options.onLeaveCancelled]
        const { started, ended } = reports(report[layer], shown)

        const ifCurrent = (callback: () => void) => () => {
          if (current === run)
            callback()
        }

        /** Its classes are gone, and a layer that left is hidden, by the time the modal reports it. */
        const finish = ifCurrent(() => {
          const last = ++run
          cancel = () => shown && ended()
          render({ shown, classes: '' })
          afterRender(() => {
            if (last !== run)
              return
            cancel = undefined
            const el = element(layer)
            if (el)
              after?.(el)
            ended()
          })
        })

        cancel = () => {
          const el = element(layer)
          if (el)
            cancelled?.(el)
          /** An overlay covered while it enters is done entering too. */
          if (shown)
            ended()
        }

        started()
        render({ shown: true, classes: classesOf(options, phase, 'From', 'Active') })
        afterRender(ifCurrent(() => {
          const el = element(layer)
          if (!el) {
            finish()
            return
          }
          const hooked = hook?.(el, finish)
          /** The browser has to compute the first styles for a transition to start from them. */
          el.getBoundingClientRect()
          if (keptLayout)
            skipTransitions(el)
          ifCurrent(() => {
            render({ shown: true, classes: classesOf(options, phase, 'Active', 'To') })
            if (hook && hook.length > 1)
              return
            if (isThenable(hooked)) {
              Promise.resolve(hooked).then(finish, (error) => {
                finish()
                /** What `finished` of an animation gives when that is cancelled, as when the transition was overtaken. */
                if (error?.name !== 'AbortError')
                  throw error
              })
            }
            else {
              afterRender(ifCurrent(() => whenEnded(el, durationOf(options, phase), finish)))
            }
          })()
        }))
      }

      return {
        show,
        jump(shown: boolean) {
          heading = shown
          run++
          cancel = undefined
          render({ shown, classes: '' })
        },
      }
    }

    const layers = { content: createLayer('content'), overlay: createLayer('overlay') }
    return {
      show: (layer, shown) => layers[layer].show(shown),
      jump: (layer, shown) => layers[layer].jump(shown),
    }
  }
}

function reports({ enterStarted, enterEnded, leaveStarted, leaveEnded }: LayerReport, shown: boolean) {
  return shown ? { started: enterStarted, ended: enterEnded } : { started: leaveStarted, ended: leaveEnded }
}

function classesOf(options: TransitionOptions, phase: Phase, ...steps: ('From' | 'Active' | 'To')[]) {
  return steps
    .map(step => options[`${phase}${step}Class`] ?? (options.name ? `${options.name}-${phase}-${step.toLowerCase()}` : ''))
    .filter(Boolean)
    .join(' ')
}

function durationOf({ duration }: TransitionOptions, phase: Phase) {
  return typeof duration === 'object' ? duration[phase] : duration
}

/** Also what an animation library returns, such as the tween of GSAP or the controls of Motion, which are no promises themselves. */
function isThenable(value: unknown): value is PromiseLike<unknown> {
  return typeof (value as PromiseLike<unknown> | null | undefined)?.then === 'function'
}

/**
 * Puts an element at once where its CSS transitions take it. One that was hidden but kept its layout would set out for the
 * place its enter starts from, and turn back before it got there.
 */
export function skipTransitions(el: HTMLElement) {
  el.getAnimations?.().forEach(animation => animation instanceof CSSTransition && animation.cancel())
}

/** Not one that is paused or repeats for ever, nor one that follows a scroll position, whose end is not a number. */
export function willEnd({ playState, effect }: Animation) {
  return playState !== 'paused' && Number.isFinite(effect?.getComputedTiming().endTime)
}

/** Calls back once the transitions and animations of the element have ended, or after `duration`. */
export function whenEnded(el: HTMLElement, duration: number | undefined, callback: () => void, type?: 'transition' | 'animation') {
  if (duration !== undefined) {
    setTimeout(() => hasPage() && callback(), duration)
    return
  }
  /** A hidden page runs no transition, and jsdom knows none. */
  const animations = document.visibilityState === 'hidden' ? [] : el.getAnimations?.() ?? []
  const running = animations.filter(animation => animation.playState === 'running' && willEnd(animation)
    && (!type || animation instanceof (type === 'animation' ? CSSAnimation : CSSTransition)))
  if (!running.length)
    callback()
  else
    /** Looked at again: a transition whose target changed meanwhile goes on as a new one. */
    Promise.allSettled(running.map(animation => animation.finished)).then(() => whenEnded(el, undefined, callback, type))
}
