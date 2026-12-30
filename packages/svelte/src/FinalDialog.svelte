<script module lang="ts">
  import type { DialogOptions } from '@final-modal/core'
  import type { HTMLDialogAttributes } from 'svelte/elements'
  import type { ModalLifecycleProps } from './lifecycle.svelte.js'
  import type { ModalChildren } from './modals.js'

  export interface FinalDialogProps extends ModalLifecycleProps, DialogOptions, Omit<HTMLDialogAttributes, 'open' | 'children'> {
    children?: ModalChildren | undefined
  }
</script>

<!--
@component
A native `<dialog>`, without any style of its own. Unlike `FinalModal`, its content is mounted while it is closed, and it
leaves the scroll of the page alone unless told otherwise. The browser gives the focus to the first control inside, or to
the one with an `autofocus` attribute.
-->
<script lang="ts">
  import { createDialog } from '@final-modal/core'
  import { untrack } from 'svelte'
  import { connect, entryFor, followOpen, lifecycleConfig } from './lifecycle.svelte.js'
  import { provideModal, readable, setParent } from './modals.js'
  import { followStyle } from './style.svelte.js'

  let {
    open = $bindable(),
    onOpenChange,
    modalId,
    onBeforeOpen,
    onOpened,
    onBeforeClose,
    onClosed,
    modal,
    lockScroll,
    oncancel,
    onclose,
    children,
    style,
    ...attributes
  }: FinalDialogProps = $props()

  const latest = () => ({
    open,
    onOpenChange(next: boolean) {
      open = next
      onOpenChange?.(next)
    },
    modalId,
    onBeforeOpen,
    onOpened,
    onBeforeClose,
    onClosed,
    modal,
    lockScroll,
  })

  const entry = entryFor(untrack(() => open))
  const dialog = createDialog({
    ...lifecycleConfig(latest, entry),
    options: () => untrack(latest),
  })
  const read = readable(dialog)
  connect(latest, dialog)
  followOpen(entry, dialog, () => open, next => open = next)

  const context = {
    close: () => void dialog.toggle(false),
    get status() {
      return read().status
    },
  }
  provideModal(context)
  setParent(dialog)

  const restyle = followStyle(() => style)

  /** The event can come once the component is gone, when Svelte warns about reading a prop. */
  let tellClosed: typeof onclose
  $effect.pre(() => {
    tellClosed = onclose
  })
</script>

<dialog
  {...restyle}
  {...attributes}
  style={untrack(() => style)}
  oncancel={(event) => {
    oncancel?.(event)
    dialog.onCancel(event)
  }}
  onclose={event => dialog.onClose(() => tellClosed?.(event))}
  {@attach dialog.setElement}
>
  {@render children?.(context)}
</dialog>
