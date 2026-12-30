import { FinalDialogElement } from './FinalDialogElement'
import { FinalModalElement } from './FinalModalElement'
import { upgrade } from './ModalElement'

declare global {
  interface HTMLElementTagNameMap {
    'final-modal': FinalModalElement
    'final-dialog': FinalDialogElement
  }
}

/**
 * Defines `<final-modal>` and `<final-dialog>`. Does nothing on a server, or for a name that is taken.
 * @param registry - The one of a shadow root, for the elements in there. Without it, that of the page.
 */
export function define(registry: CustomElementRegistry | null | undefined = globalThis.customElements) {
  /** A class can only have one name, and the exported ones are free for a name of the app's own. */
  const elements = { 'final-modal': class extends FinalModalElement {}, 'final-dialog': class extends FinalDialogElement {} }
  upgrade(() => {
    for (const [name, element] of Object.entries(elements)) {
      if (registry && !registry.get(name))
        registry.define(name, element)
    }
  })
}
