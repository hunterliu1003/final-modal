import { FinalDialogElement } from './FinalDialogElement'
import { FinalModalElement } from './FinalModalElement'
import { upgrade } from './ModalElement'

declare global {
  interface HTMLElementTagNameMap {
    'final-modal': FinalModalElement
    'final-dialog': FinalDialogElement
  }
}

/** Defines `<final-modal>` and `<final-dialog>`. Does nothing on a server, or for a name that is taken. */
export function define(registry: CustomElementRegistry | null | undefined = globalThis.customElements) {
  upgrade(() => {
    for (const [name, element] of [['final-modal', FinalModalElement], ['final-dialog', FinalDialogElement]] as const) {
      if (registry && !registry.get(name))
        registry.define(name, element)
    }
  })
}
