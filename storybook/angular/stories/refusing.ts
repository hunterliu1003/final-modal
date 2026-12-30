import type { StoppableEvent } from '@final-modal/angular'
import { computed, Directive, inject, signal } from '@angular/core'
import { FinalModal } from '@final-modal/angular'
import { refused } from '../../shared/texts'

@Directive({ selector: 'final-modal[refusing]', exportAs: 'refusing' })
export class Refusing {
  /** It opens at once the first time. */
  private readonly left = signal(0)
  readonly status = computed(() => refused(this.left()))

  constructor() {
    const refuse = (event: StoppableEvent) => {
      if (this.left() > 0)
        event.stop()
      this.left.update(left => left > 0 ? left - 1 : 3)
    }
    const { beforeOpen, beforeClose } = inject(FinalModal)
    beforeOpen.subscribe(refuse)
    beforeClose.subscribe(refuse)
  }
}
