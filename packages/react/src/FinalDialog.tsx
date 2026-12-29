import type { DialogOptions, ModalInstance } from '@final-modal/core'
import type { ComponentPropsWithoutRef } from 'react'
import type { ModalLifecycleProps } from './lifecycle'
import type { ModalChildren } from './modals'
import { createDialog } from '@final-modal/core'
import { forwardRef, useContext, useMemo, useState } from 'react'
import { useAfterRender, useIsomorphicLayoutEffect, useLatest, useMergedRef, useSource } from './hooks'
import { lifecycleConfig, useEntry, useRegistered } from './lifecycle'
import { ModalContextProvider, ModalsContext } from './modals'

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

  const entry = useEntry(props)
  const afterRender = useAfterRender()
  const modals = useContext(ModalsContext)
  const latest = useLatest({ props, entry })

  const [{ dialog, instance, setElement }] = useState(() => {
    let element: HTMLDialogElement | undefined
    const instance: ModalInstance = {
      id: () => latest.current.props.modalId,
      get: () => dialog.get(),
      toggle: ((show?: boolean) => dialog.toggle(show)) as ModalInstance['toggle'],
    }
    const dialog = createDialog({
      ...lifecycleConfig(latest, afterRender),
      element: () => element,
      options: () => latest.current.props,
      afterRender,
      registry: modals.registryOf(instance),
    })
    return {
      dialog,
      instance,
      setElement: (el: HTMLDialogElement | null) => {
        element = el ?? undefined
      },
    }
  })
  const { status } = useSource(dialog)

  useRegistered(instance, props.modalId, entry, dialog.sync)
  useIsomorphicLayoutEffect(() => {
    dialog.mount()
    return () => dialog.suspend(true)
  }, [dialog])
  useIsomorphicLayoutEffect(dialog.sync)

  const setRoot = useMergedRef(setElement, ref)
  const context = useMemo(() => ({ close: () => dialog.toggle(false), status }), [dialog, status])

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
        onClose?.(event)
        dialog.onClose()
      }}
    >
      <ModalContextProvider modal={context}>{children}</ModalContextProvider>
    </dialog>
  )
})
