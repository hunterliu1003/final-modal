import type { DialogOptions } from '@final-modal/core'
import type { ComponentPropsWithoutRef } from 'react'
import type { ModalLifecycleProps } from './lifecycle'
import type { ModalChildren } from './modals'
import { createDialog } from '@final-modal/core'
import { forwardRef, Suspense, useContext, useMemo, useState } from 'react'
import { useAfterRender, useHydrating, useIsomorphicLayoutEffect, useLatest, useMergedRef, useMount, useSource } from './hooks'
import { lifecycleConfig, useEntry } from './lifecycle'
import { ModalContextProvider, ModalsContext, ParentContext } from './modals'

export interface FinalDialogProps extends ModalLifecycleProps, DialogOptions, Omit<ComponentPropsWithoutRef<'dialog'>, 'open' | 'children'> {
  children?: ModalChildren
}

/**
 * A native `<dialog>`, without any style of its own. Unlike `FinalModal`, its content is mounted while it is closed, and it
 * leaves the scroll of the page alone unless told otherwise. The browser gives the focus to the first control inside, or to
 * the one with an `autofocus` attribute, which React does not render: `ref={el => el?.setAttribute('autofocus', '')}` does.
 */
export const FinalDialog = /* @__PURE__ */ forwardRef<HTMLDialogElement, FinalDialogProps>(function FinalDialog(props, ref) {
  const {
    open,
    defaultOpen,
    onOpenChange,
    modalId,
    onBeforeOpen,
    onOpened,
    onBeforeClose,
    onClosed,
    modal,
    lockScroll,
    onCancel,
    onClose,
    children,
    ...attributes
  } = props

  const latest = useLatest({ props, entry: useEntry(props) })
  const afterRender = useAfterRender()
  const modals = useContext(ModalsContext)
  const parent = useContext(ParentContext)
  const [dialog] = useState(() => createDialog({
    ...lifecycleConfig(latest, modals, parent, afterRender),
    options: () => latest.current.props,
  }))
  const { status } = useSource(dialog)
  const [hydrated] = useState(useHydrating())

  useMount(dialog)
  useIsomorphicLayoutEffect(dialog.sync)

  const setRoot = useMergedRef(dialog.setElement, ref)
  const context = useMemo(() => ({ close: () => void dialog.toggle(false), status }), [dialog, status])

  const content = <ModalContextProvider modal={context}>{children}</ModalContextProvider>
  return (
    <dialog
      {...attributes}
      ref={setRoot}
      /** In React these two also come up from a dialog inside this one. */
      onCancel={(event) => {
        if (event.target !== event.currentTarget)
          return
        onCancel?.(event)
        dialog.onCancel(event.nativeEvent)
      }}
      onClose={(event) => {
        if (event.target !== event.currentTarget)
          return
        dialog.onClose(() => onClose?.(event))
      }}
    >
      <ParentContext.Provider value={dialog}>
        {hydrated ? content : <Suspense fallback={null}>{content}</Suspense>}
      </ParentContext.Provider>
    </dialog>
  )
})
