import type { Modal, ModalInstance, ModalOptions, ModalTransition, ViewOptions } from '@final-modal/core'
import type { ComponentPropsWithoutRef, CSSProperties, ReactNode } from 'react'
import type { ModalLifecycleProps } from './lifecycle'
import type { ModalChildren } from './modals'
import { createModal, createTransitions, getModalView, isTrapped } from '@final-modal/core'
import { createContext, forwardRef, useContext, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { classNames, useAfterRender, useHydrating, useIsomorphicLayoutEffect, useLatest, useMergedRef, useSource } from './hooks'
import { lifecycleConfig, useEntry, useRegistered } from './lifecycle'
import { ModalContextProvider, ModalsContext } from './modals'

export interface FinalModalProps extends ModalLifecycleProps, ModalOptions, Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  children?: ModalChildren
  /** Where to render it: an element or its selector, or `false` for where it is declared. */
  appendTo?: string | Element | DocumentFragment | false
  /** Keep the closed modal in the DOM: hidden with `display`, or with `visibility`, which also keeps its layout. */
  keepMounted?: ViewOptions['keepMounted']
  contentTransition?: ModalTransition
  overlayTransition?: ModalTransition
  contentClassName?: string
  contentStyle?: CSSProperties
  overlayClassName?: string
  overlayStyle?: CSSProperties
  /** What to swipe with `showSwipeBanner`, in place of a bar at each side of the screen. */
  swipeBanner?: ReactNode
  /** A click outside the content while `clickToClose` is false. */
  onClickOutside?: () => void
}

const ParentContext = createContext<Modal | undefined>(undefined)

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

  const [{ modal, instance, setters }] = useState(() => {
    const instance: ModalInstance = {
      id: () => latest.current.props.modalId,
      get: () => modal.get(),
      toggle: ((show?: boolean) => modal.toggle(show)) as Modal['toggle'],
    }
    const { events, ...config } = lifecycleConfig(latest, afterRender)
    const modal = createModal({
      ...config,
      events: { ...events, clickOutside: () => latest.current.props.onClickOutside?.() },
      options: () => latest.current.props,
      afterRender,
      transitions: createTransitions({
        content: () => latest.current.props.contentTransition,
        overlay: () => latest.current.props.overlayTransition,
      }),
      registry: modals.registryOf(instance),
      stack: modals.stack,
      topLayer: root => latest.current.inPlace && isTrapped(root),
      parent,
    })
    const setter = (name: Parameters<Modal['setElement']>[0]) => (element: HTMLElement | null) => modal.setElement(name, element)
    return {
      modal,
      instance,
      setters: { root: setter('root'), content: setter('content'), overlay: setter('overlay'), swipeBanner: setter('swipeBanner') },
    }
  })
  const state = useSource(modal, modal.getInitial)
  if (inPlace && !hydrating && !state.visible)
    setInPlace(false)

  useRegistered(instance, entry, modal.sync)
  useIsomorphicLayoutEffect(() => {
    modal.mount(inPlace && state.visible)
    return () => modal.suspend(true)
  }, [modal])
  useIsomorphicLayoutEffect(modal.sync)

  const setRoot = useMergedRef<HTMLDivElement>(setters.root, ref)
  const context = useMemo(() => ({ close: () => modal.toggle(false), status: state.status }), [modal, state.status])

  const view = getModalView(state, { ...props, keepMounted: keepMounted ?? entry?.keepAlive })
  /** A closed modal waits for the portal it goes into, which a server cannot render. */
  if (!view.mounted || (hydrating && !state.visible))
    return null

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
        tabIndex={0}
      >
        <ParentContext.Provider value={modal}>
          <ModalContextProvider modal={context}>{children}</ModalContextProvider>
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

  if (inPlace || appendTo === false)
    return root
  return createPortal(root, state.coveringDialog ?? targetOf(appendTo))
})

function targetOf(appendTo: string | Element | DocumentFragment | null = null) {
  if (typeof appendTo !== 'string')
    return appendTo ?? document.body
  const target = document.querySelector(appendTo)
  if (!target)
    console.warn(`[Final Modal] Nothing matches appendTo="${appendTo}": the modal is in the body instead.`)
  return target ?? document.body
}
