import type { ElementView, ModalElements, ModalTransition, ViewOptions } from '@final-modal/core'
import type { ComponentProps, JSX } from '@solidjs/web'
import type { ModalLifecycleProps } from './lifecycle'
import type { ModalChildren } from './modals'
import { createModal, createTransitions, getModalView, isClipped } from '@final-modal/core'
import { isServer, Portal } from '@solidjs/web'
import { children, createEffect, createMemo, createSignal, flush, isHydrating, Loading, merge, omit, onCleanup, Show } from 'solid-js'
import { LIFECYCLE_PROPS, lifecycleConfig, useEntry } from './lifecycle'
import { contextOf, ModalContextProvider, ParentContext } from './modals'
import { connect, createRendering, untracked, watchPlace } from './rendering'

export interface FinalModalProps extends ModalLifecycleProps, ViewOptions, Omit<ComponentProps<'div'>, 'children' | 'class' | 'style'> {
  children?: ModalChildren
  /**
   * Where to render it: an element or its selector, or `false` for where it is declared.
   * @default 'body'
   */
  appendTo?: string | Element | ShadowRoot | false | null | undefined
  /** How the content enters and leaves: a CSS transition such as `vfm-fade`, or its options. Without one, it does so at once. */
  contentTransition?: ModalTransition | undefined
  /** How the overlay enters and leaves. */
  overlayTransition?: ModalTransition | undefined
  /** For the root, which fills the screen. The box around the children takes `contentClass`. */
  class?: JSX.ClassValue
  /** For the root, which fills the screen. The box around the children takes `contentStyle`. */
  style?: JSX.CSSProperties | undefined
  /** For the box around the children. `class` goes to the root, which fills the screen. */
  contentClass?: JSX.ClassValue
  /** For the box around the children. `style` goes to the root, which fills the screen. */
  contentStyle?: JSX.CSSProperties | undefined
  /** For the backdrop behind the content. */
  overlayClass?: JSX.ClassValue
  /** For the backdrop behind the content. */
  overlayStyle?: JSX.CSSProperties | undefined
  /** What to swipe with `showSwipeBanner`, in place of a bar at each side of the screen. */
  swipeBanner?: JSX.Element
  /** A click outside the content while `clickToClose` is false. */
  onClickOutside?: (() => void) | undefined
}

export function FinalModal(props: FinalModalProps): JSX.Element {
  const attributes = omit(
    props,
    ...LIFECYCLE_PROPS,
    'onClickOutside',
    'hideOverlay',
    'overlayBehavior',
    'clickToClose',
    'escToClose',
    'background',
    'focusTrap',
    'lockScroll',
    'reserveScrollBarGap',
    'zIndexFn',
    'swipeToClose',
    'threshold',
    'showSwipeBanner',
    'preventNavigationGestures',
    'appendTo',
    'keepMounted',
    'contentTransition',
    'overlayTransition',
    'contentClass',
    'contentStyle',
    'overlayClass',
    'overlayStyle',
    'swipeBanner',
    'children',
    'class',
    'style',
    'ref',
  )

  const given = untracked(props)
  const { afterRender, follow } = createRendering()
  const { events, ...config } = lifecycleConfig(given, afterRender)
  const modal = createModal({
    ...config,
    events: { ...events, clickOutside: () => given.onClickOutside?.() },
    options: () => given,
    transitions: createTransitions({
      content: () => given.contentTransition,
      overlay: () => given.overlayTransition,
    }),
    topLayer: root => !place() && isClipped(root),
  })

  /** A server cannot render into a portal. What it rendered moves there once it is hydrated. */
  const hydrating = isServer || isHydrating()
  const [inPlace, setInPlace] = createSignal(hydrating)
  const initial = hydrating ? modal.getInitial() : modal.get()
  const state = follow(modal, initial)
  const context = contextOf(modal, initial.status)

  const entry = useEntry(props)
  const options = merge(props, {
    get keepMounted() {
      return props.keepMounted ?? entry()?.keepAlive
    },
  })
  const view = createMemo(() => getModalView(state(), options))
  /** A closed modal waits for the portal it goes into. */
  const mounted = createMemo(() => view().mounted && (state().visible || !inPlace()))
  /** Once each time it is mounted: something else that matches later would take the modal along. */
  const target = createMemo(() => mounted() && !inPlace() && props.appendTo !== false ? targetOf(props.appendTo) : undefined)
  const place = createMemo(() => target() && (state().coveringDialog ?? target()))

  connect({
    mount() {
      const rendered = hydrating && initial.visible
      if (rendered && !isLoading(root() as Element)) {
        const restore = saveState(root() as Element)
        setInPlace(false)
        flush()
        restore()
      }
      modal.mount(rendered)
    },
    sync: modal.sync,
    unmount: modal.unmount,
  }, () => [props.open, props.modalId, props.lockScroll])

  createEffect(() => state().visible, (visible) => {
    if (!visible)
      setInPlace(false)
  })

  /** A ref does not tell that its element is gone. */
  function element(name: keyof ModalElements) {
    onCleanup(() => modal.setElement(name, undefined))
    return (element: HTMLElement) => modal.setElement(name, element)
  }

  /** Created once, so that it keeps its state when it moves. */
  const root = children(() => (
    <Show when={mounted()}>
      <div
        role="dialog"
        aria-modal={props.background === 'interactive' ? undefined : 'true'}
        {...attributes}
        ref={[element('root'), props.ref]}
        class={[view().root.class, props.class]}
        style={styleOf(view().root, props.style)}
      >
        <Show when={!props.hideOverlay}>
          <div
            ref={element('overlay')}
            class={[view().overlay.class, props.overlayClass]}
            style={styleOf(view().overlay, props.overlayStyle)}
            aria-hidden="true"
          />
        </Show>
        <div
          ref={element('content')}
          class={[view().content.class, props.contentClass]}
          style={styleOf(view().content, props.contentStyle)}
          tabindex="0"
        >
          <ParentContext value={modal}>
            {/** Content that still loads would otherwise hold the modal back, and the page around it. */}
            <Loading>
              <ModalContextProvider modal={context}>{props.children}</ModalContextProvider>
            </Loading>
            <Show when={props.showSwipeBanner || props.preventNavigationGestures}>
              <div ref={element('swipeBanner')} class="vfm-swipe-banner-container">
                <Show
                  when={props.showSwipeBanner && props.swipeBanner}
                  fallback={(
                    <>
                      <div class="vfm-swipe-banner-back" />
                      <div class="vfm-swipe-banner-forward" />
                    </>
                  )}
                >
                  {banner => <>{banner()}</>}
                </Show>
              </div>
            </Show>
          </ParentContext>
        </div>
      </div>
    </Show>
  ))

  /** Stands where the modal is declared. Not the text node that the portal leaves there: Solid may use that for other text. */
  const marker = isServer ? undefined : document.createComment('')
  const placeholder = isServer ? undefined : document.createComment('')
  watchPlace(() => place() ? marker : root() as Element | undefined, () => state().visible, {
    /** Solid leaves what is in a portal on the page then, but does not update it. */
    suspend() {
      modal.suspend()
      if (place())
        (root() as Element).replaceWith(placeholder!)
    },
    mount() {
      placeholder!.replaceWith(...root.toArray() as Element[])
      modal.mount()
    },
  })

  return (
    <Show when={place()} fallback={root()}>
      {marker}
      <Portal mount={place()}>{root()}</Portal>
    </Show>
  )
}

/** Solid looks for what a server still has to send only in the element it hydrates: moved out of there, the content would be created again. */
function isLoading(root: Element) {
  return !!root.querySelector('template[id^="pl-"]')
}

/** Safari has no `moveBefore()`: an element that moves there loses the focus, and what it was scrolled to. */
function saveState(root: Element) {
  const focused = document.activeElement
  const scrolled = [root, ...root.querySelectorAll('*')]
    .map(element => ({ element, top: element.scrollTop, left: element.scrollLeft }))
    .filter(({ top, left }) => top || left)
  return () => {
    scrolled.forEach(({ element, top, left }) => element.scrollTo({ top, left, behavior: 'instant' }))
    if (focused !== document.activeElement && root.contains(focused))
      (focused as HTMLElement).focus({ preventScroll: true })
  }
}

/** Solid takes the names that CSS has. */
function styleOf({ style: { zIndex, ...style } }: ElementView, own: JSX.CSSProperties | undefined): JSX.CSSProperties {
  return { ...own, ...style, ...(zIndex === undefined ? {} : { 'z-index': zIndex }) }
}

function targetOf(appendTo: string | Element | ShadowRoot | null = null) {
  if (typeof appendTo !== 'string')
    return appendTo ?? document.body
  const target = document.querySelector(appendTo)
  if (!target)
    console.warn(`[Final Modal] Nothing matches appendTo="${appendTo}": the modal is in the body instead.`)
  return target ?? document.body
}
