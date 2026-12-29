import type { ModalElements, ModalTransition, ViewOptions } from '@final-modal/core'
import type { ComponentPropsWithoutRef, CSSProperties, ReactNode } from 'react'
import type { ModalLifecycleProps } from './lifecycle'
import type { ModalChildren } from './modals'
import { createModal, createTransitions, getModalView, isClipped } from '@final-modal/core'
import { forwardRef, Suspense, useContext, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { classNames, useAfterRender, useHydrating, useIsomorphicLayoutEffect, useLatest, useMergedRef, useMount, useSource } from './hooks'
import { lifecycleConfig, useEntry } from './lifecycle'
import { ModalContextProvider, ModalsContext, ParentContext } from './modals'

export interface FinalModalProps extends ModalLifecycleProps, ViewOptions, Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  children?: ModalChildren
  /**
   * Where to render it: an element or its selector, or `false` for where it is declared.
   * @default 'body'
   */
  appendTo?: string | Element | DocumentFragment | false | null | undefined
  /** How the content enters and leaves: a CSS transition such as `vfm-fade`, or its options. Without one, it does so at once. */
  contentTransition?: ModalTransition | undefined
  /** How the overlay enters and leaves. */
  overlayTransition?: ModalTransition | undefined
  /** For the box around the children. `className` goes to the root, which fills the screen. */
  contentClassName?: string | undefined
  /** For the box around the children. `style` goes to the root, which fills the screen. */
  contentStyle?: CSSProperties | undefined
  /** For the backdrop behind the content. */
  overlayClassName?: string | undefined
  /** For the backdrop behind the content. */
  overlayStyle?: CSSProperties | undefined
  /** What to swipe with `showSwipeBanner`, in place of a bar at each side of the screen. */
  swipeBanner?: ReactNode
  /** A click outside the content while `clickToClose` is false. */
  onClickOutside?: (() => void) | undefined
}

export const FinalModal = /* @__PURE__ */ forwardRef<HTMLDivElement, FinalModalProps>(function FinalModal(props, ref) {
  const {
    open,
    defaultOpen,
    onOpenChange,
    modalId,
    onBeforeOpen,
    onOpened,
    onBeforeClose,
    onClosed,
    onClickOutside,
    hideOverlay,
    overlayBehavior,
    clickToClose,
    escToClose,
    background,
    focusTrap,
    lockScroll,
    reserveScrollBarGap,
    zIndexFn,
    swipeToClose,
    threshold,
    showSwipeBanner,
    preventNavigationGestures,
    appendTo,
    keepMounted,
    contentTransition,
    overlayTransition,
    contentClassName,
    contentStyle,
    overlayClassName,
    overlayStyle,
    swipeBanner,
    children,
    className,
    style,
    ...attributes
  } = props

  const hydrating = useHydrating()
  const entry = useEntry(props)
  const afterRender = useAfterRender()
  const modals = useContext(ModalsContext)
  const parent = useContext(ParentContext)
  /** Moving what the server rendered into a portal would create it again, so it stays in its place until it has closed. */
  const [inPlace, setInPlace] = useState(hydrating)
  const latest = useLatest({ props, entry, inPlace })

  const [{ modal, setters }] = useState(() => {
    const { events, ...config } = lifecycleConfig(latest, modals, parent, afterRender)
    const modal = createModal({
      ...config,
      events: { ...events, clickOutside: () => latest.current.props.onClickOutside?.() },
      options: () => latest.current.props,
      transitions: createTransitions({
        content: () => latest.current.props.contentTransition,
        overlay: () => latest.current.props.overlayTransition,
      }),
      topLayer: root => latest.current.inPlace && isClipped(root),
    })
    const setter = (name: keyof ModalElements) => (element: HTMLElement | null) => modal.setElement(name, element)
    return { modal, setters: { root: setter('root'), content: setter('content'), overlay: setter('overlay'), swipeBanner: setter('swipeBanner') } }
  })
  const state = useSource(modal, modal.getInitial)
  const view = getModalView(state, { ...props, keepMounted: keepMounted ?? entry?.keepAlive })
  /** One that a server rendered and that stays mounted never leaves. */
  if (inPlace && !hydrating && !state.visible && !(view.mounted && modal.getInitial().visible))
    setInPlace(false)

  useMount({ ...modal, mount: () => modal.mount(inPlace && state.visible) })
  useIsomorphicLayoutEffect(modal.sync)

  const setRoot = useMergedRef<HTMLDivElement>(setters.root, ref)
  const context = useMemo(() => ({ close: () => void modal.toggle(false), status: state.status }), [modal, state.status])

  /** A closed modal waits for the portal it goes into, which a server cannot render. */
  const mounted = view.mounted && !(hydrating && !state.visible)
  /** Once each time it is mounted: something else that matches later would take the modal along. */
  const target = useMemo(() => mounted && !inPlace && appendTo !== false ? targetOf(appendTo) : undefined, [mounted, inPlace, appendTo])
  if (!mounted)
    return null

  const content = <ModalContextProvider modal={context}>{children}</ModalContextProvider>
  const root = (
    <div
      role="dialog"
      aria-modal={background === 'interactive' ? undefined : true}
      {...attributes}
      ref={setRoot}
      className={classNames(view.root.class, className)}
      style={{ ...style, ...view.root.style }}
    >
      {!hideOverlay && (
        <div
          ref={setters.overlay}
          className={classNames(view.overlay.class, overlayClassName)}
          style={{ ...overlayStyle, ...view.overlay.style }}
          aria-hidden="true"
        />
      )}
      <div
        ref={setters.content}
        className={classNames(view.content.class, contentClassName)}
        style={{ ...contentStyle, ...view.content.style }}
        tabIndex={view.content.tabindex}
      >
        <ParentContext.Provider value={modal}>
          {/** Content that still loads would otherwise hide the page around the modal. React 18 drops what a server rendered in one. */}
          {inPlace ? content : <Suspense fallback={null}>{content}</Suspense>}
          {(showSwipeBanner || preventNavigationGestures) && (
            <div ref={setters.swipeBanner} className="vfm-swipe-banner-container">
              {(showSwipeBanner && swipeBanner) || (
                <>
                  <div className="vfm-swipe-banner-back" />
                  <div className="vfm-swipe-banner-forward" />
                </>
              )}
            </div>
          )}
        </ParentContext.Provider>
      </div>
    </div>
  )

  return target ? createPortal(root, state.coveringDialog ?? target) : root
})

function targetOf(appendTo: string | Element | DocumentFragment | null = null) {
  if (typeof appendTo !== 'string')
    return appendTo ?? document.body
  const target = document.querySelector(appendTo)
  if (!target)
    console.warn(`[Final Modal] Nothing matches appendTo="${appendTo}": the modal is in the body instead.`)
  return target ?? document.body
}
