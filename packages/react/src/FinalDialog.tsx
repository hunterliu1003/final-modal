import type { DialogOptions, ModalInstance } from '@final-modal/core'
import type { ComponentPropsWithoutRef } from 'react'
import type { ModalLifecycleProps } from './lifecycle'
import type { ModalChildren } from './modals'
import { createDialog } from '@final-modal/core'
import { forwardRef, useContext, useMemo, useState } from 'react'
import { useAfterRender, useIsomorphicLayoutEffect, useLatest, useMergedRef, useSource } from './hooks'
import { lifecycleConfig, useEntry, useRegistered } from './lifecycle'
import { ModalContent, ModalsContext } from './modals'

export interface FinalDialogProps extends ModalLifecycleProps, DialogOptions, Omit<ComponentPropsWithoutRef<'dialog'>, 'open' | 'children'> {
  children?: ModalChildren
}

/** A native `<dialog>`, without any style of its own. */
export const FinalDialog = forwardRef<HTMLDialogElement, FinalDialogProps>((props, ref) => {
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

  useRegistered(instance, entry, dialog.sync)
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
      onCancel={(event) => {
        onCancel?.(event)
        dialog.onCancel(event.nativeEvent)
      }}
      /** In React these two also come up from a dialog inside this one. */
      onClose={(event) => {
        if (event.target !== event.currentTarget)
          return
        onClose?.(event)
        dialog.onClose()
      }}
    >
        if (event.target !== event.currentTarget)
          return
      <ModalContent modal={context}>{children}</ModalContent>
    </dialog>
  )
})
FinalDialog.displayName = 'FinalDialog'
