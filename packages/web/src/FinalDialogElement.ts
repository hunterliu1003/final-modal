import type { Listens, ModalEventMap } from './ModalElement'
import type { FinalDialogOptions } from './options'
import { createDialog } from '@final-modal/core'
import { h } from './dom'
import { ModalElement } from './ModalElement'
import { dialogOptions } from './options'
import { dialogStyles } from './styles'

// eslint-disable-next-line ts/no-unsafe-declaration-merging
export interface FinalDialogElement extends FinalDialogOptions {
  addEventListener: Listens<FinalDialogElement, ModalEventMap>
  removeEventListener: Listens<FinalDialogElement, ModalEventMap>
}

/**
 * Goes around a native `<dialog>`, and gives it the events, transitions and results of a modal.
 * A button with `commandfor` opens and closes it with the commands `--open`, `--close` and `--toggle`.
 *
 * @tag final-dialog
 * @attr {boolean} open - Whether the dialog is open.
 * @attr {string} modal-id - For `modals` to open and close it from elsewhere. Without one, that is its `id`.
 * @attr {boolean} no-modal - Open with `show()`, and not with `showModal()`.
 * @attr {boolean} lock-scroll - Lock the scroll of the page while the dialog is open.
 * @fires {CustomEvent<null>} beforeopen - Before it opens. `preventDefault()` keeps it closed.
 * @fires {CustomEvent<null>} opened - Its enter transition has ended.
 * @fires {CustomEvent<null>} beforeclose - Before it closes. `preventDefault()` keeps it open.
 * @fires {CustomEvent<null>} closed - Its leave transition has ended.
 * @fires {CustomEvent<{ open: boolean }>} openchange - It opened or closed by itself, or a change was prevented.
 * @slot - The `<dialog>`.
 */
// eslint-disable-next-line ts/no-unsafe-declaration-merging
export class FinalDialogElement extends ModalElement<FinalDialogOptions> {
  static {
    this.accept(dialogOptions)
  }

  protected readonly probe = h('div')
  protected readonly core = createDialog({
    ...this.config(),
    events: {
      ...this.config().events,
      /** It can be open already when it is taken over. */
      stopped: opening => opening && this.#dialog?.close(),
    },
    options: () => this.options,
  })

  #dialog: HTMLDialogElement | undefined
  /** A morph takes away the `open` that the browser wrote. */
  readonly #attributes = new MutationObserver(() => this.refresh())
  /** While the page hears of a close. */
  #telling = false

  protected build(root: ShadowRoot) {
    root.append(h('slot'), this.probe)
    root.addEventListener('slotchange', () => this.update())
    /** On the way to the dialog, so before the listeners that the page has on it. */
    this.addEventListener('beforetoggle', this.#onBeforetoggle, true)
    this.addEventListener('cancel', this.#onCancel, true)
    this.addEventListener('close', this.#onClose, true)
  }

  protected sheets(document: Document) {
    return [dialogStyles(document)]
  }

  protected render() {
    const dialog = this.querySelector('dialog') ?? undefined
    if (dialog !== this.#dialog) {
      /** Later, core would wait for a `close` event that does not get here any more. */
      this.#dialog?.close()
      this.#dialog = dialog
      this.#attributes.disconnect()
      if (dialog)
        this.#attributes.observe(dialog, { attributeFilter: ['open'] })
      /** Opened before this element could notice, such as by a command while the script was loading. */
      if (dialog?.open)
        this.open = true
    }
    /** Without a dialog it waits for one, as in a part of the page that is hidden. */
    this.probe.hidden = !dialog
    if (this.isConnected)
      this.core.setElement(dialog)
    /** Without the attribute it is hidden, and still covers the page. */
    if (dialog && !dialog.open && this.status !== 'closed' && dialog.matches(':modal'))
      dialog.open = true
  }

  /** The page opens it by itself, with `showModal()` or `command="show-modal"`. */
  #onBeforetoggle(event: ToggleEvent) {
    if (event.target !== this.#dialog || event.newState !== 'open')
      return
    if (!this.core.get().open)
      this.core.setOpen(true)
    /** Where the page hides it, it would only make the page inert. It shows together with that part of the page. */
    if (!this.core.get().open || this.probe.checkVisibility?.() === false)
      event.preventDefault()
  }

  /** The listeners of the page come first, one of them may prevent it. */
  #onCancel(event: Event) {
    if (event.target === this.#dialog)
      this.#dialog.addEventListener('cancel', this.core.onCancel, { once: true })
  }

  /** The page only hears of it when the dialog closed, not when it is hidden with the part of the page it is in. */
  #onClose(event: Event) {
    if (event.target !== this.#dialog || this.#telling)
      return
    event.stopImmediatePropagation()
    this.core.onClose(() => {
      this.#telling = true
      this.#dialog!.dispatchEvent(new Event('close'))
      this.#telling = false
    })
  }
}
