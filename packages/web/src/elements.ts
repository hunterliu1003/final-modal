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
  upgrade(() => {
    for (const [name, element] of [['final-modal', FinalModalElement], ['final-dialog', FinalDialogElement]] as const) {
      /** A class can only have one name, so the exported ones are left for a name of the app's own. */
      if (registry && !registry.get(name))
        registry.define(name, class extends (element as CustomElementConstructor) {})
    }
  })
}
