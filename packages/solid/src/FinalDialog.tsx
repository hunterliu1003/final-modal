import type { DialogOptions } from '@final-modal/core'
import type { ComponentProps, JSX } from '@solidjs/web'
import type { ModalLifecycleProps } from './lifecycle'
import type { ModalChildren } from './modals'
import { createDialog } from '@final-modal/core'
import { omit } from 'solid-js'
import { LIFECYCLE_PROPS, lifecycleConfig } from './lifecycle'
import { contextOf, ModalContent, ParentContext } from './modals'
import { connect, createRendering, watchPlace } from './rendering'

export interface FinalDialogProps extends ModalLifecycleProps, DialogOptions, Omit<ComponentProps<'dialog'>, 'open' | 'children' | 'onCancel' | 'onClose'> {
  children?: ModalChildren
  onCancel?: JSX.EventHandler<HTMLDialogElement, Event> | undefined
  onClose?: JSX.EventHandler<HTMLDialogElement, Event> | undefined
}

const DIALOG_PROPS = [...LIFECYCLE_PROPS, 'modal', 'lockScroll'] as const

/**
 * A native `<dialog>`, without any style of its own. Unlike `FinalModal`, its content is mounted while it is closed, and it
 * leaves the scroll of the page alone unless told otherwise. The browser gives the focus to the first control inside, or to
 * the one with an `autofocus` attribute.
 */
export function FinalDialog(props: FinalDialogProps): JSX.Element {
  const attributes = omit(props, ...DIALOG_PROPS, 'onCancel', 'onClose', 'children', 'ref')

  let root!: HTMLDialogElement
  const given: FinalDialogProps = {}
  const { afterRender, follow } = createRendering()
  const dialog = createDialog({ ...lifecycleConfig(given, afterRender), options: () => given })
  const state = follow(dialog)
  const context = contextOf(dialog)

  connect(props, DIALOG_PROPS, given, {
    mount() {
      dialog.mount()
      dialog.setElement(root)
    },
    sync: dialog.sync,
    unmount: dialog.unmount,
  })

  watchPlace(() => root, () => state().status !== 'closed', dialog)

  return (
    <dialog
      {...attributes}
      ref={[(element) => { root = element }, props.ref]}
      onCancel={(event) => {
        props.onCancel?.(event)
        dialog.onCancel(event)
      }}
      onClose={event => dialog.onClose(() => props.onClose?.(event))}
    >
      <ParentContext value={dialog}>
        <ModalContent modal={context}>{props.children}</ModalContent>
      </ParentContext>
    </dialog>
  )
}
