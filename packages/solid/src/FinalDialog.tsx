import type { DialogOptions } from '@final-modal/core'
import type { ComponentProps, JSX } from '@solidjs/web'
import type { ModalLifecycleProps } from './lifecycle'
import type { ModalChildren } from './modals'
import { createDialog } from '@final-modal/core'
import { Loading, omit } from 'solid-js'
import { LIFECYCLE_PROPS, lifecycleConfig } from './lifecycle'
import { contextOf, ModalContextProvider, ParentContext } from './modals'
import { connect, createRendering, untracked, watchPlace } from './rendering'

export interface FinalDialogProps extends ModalLifecycleProps, DialogOptions, Omit<ComponentProps<'dialog'>, 'open' | 'children' | 'onCancel' | 'onClose'> {
  children?: ModalChildren
  onCancel?: JSX.EventHandler<HTMLDialogElement, Event> | undefined
  onClose?: JSX.EventHandler<HTMLDialogElement, Event> | undefined
}

/**
 * A native `<dialog>`, without any style of its own. Unlike `FinalModal`, its content is mounted while it is closed, and it
 * leaves the scroll of the page alone unless told otherwise. The browser gives the focus to the first control inside, or to
 * the one with an `autofocus` attribute.
 */
export function FinalDialog(props: FinalDialogProps): JSX.Element {
  const attributes = omit(props, ...LIFECYCLE_PROPS, 'modal', 'lockScroll', 'onCancel', 'onClose', 'children', 'ref')

  let root!: HTMLDialogElement
  const given = untracked(props)
  const { afterRender, follow } = createRendering()
  const dialog = createDialog({ ...lifecycleConfig(given, afterRender), options: () => given })
  const state = follow(dialog)
  const context = contextOf(dialog)

  connect({
    mount() {
      dialog.mount()
      dialog.setElement(root)
    },
    sync: dialog.sync,
    unmount: dialog.unmount,
  }, () => [props.open, props.modalId, props.lockScroll])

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
        <Loading>
          <ModalContextProvider modal={context}>{props.children}</ModalContextProvider>
        </Loading>
      </ParentContext>
    </dialog>
  )
}
