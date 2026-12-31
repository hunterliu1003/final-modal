import type { Command, CommandGroup } from './commands'
import { Component, input, output, ViewEncapsulation } from '@angular/core'
import { FinalModal, FinalModalContent } from '@final-modal/angular'
import { CommandList } from './command-list'

@Component({
  selector: 'app-command-palette',
  imports: [CommandList, FinalModal, FinalModalContent],
  template: `
    <final-modal
      class="palette"
      overlayClass="palette__overlay"
      contentClass="palette__content"
      contentTransition="palette"
      [focusTrap]="focusTrap"
      aria-label="Command palette"
      (beforeOpen)="goesTo = undefined"
    >
      <app-command-list *finalModalContent="let close" [groups]="groups()" [placeholder]="placeholder()" (run)="pick($event); close()" />
    </final-modal>
  `,
  styleUrl: './command-palette.css',
  encapsulation: ViewEncapsulation.None,
})
export class CommandPalette {
  readonly groups = input.required<CommandGroup[]>()
  readonly placeholder = input.required<string>()
  readonly run = output<Command>()

  protected goesTo?: string
  protected readonly focusTrap = {
    initialFocus: 'input',
    preventScroll: true,
    /** Only what a command goes to is brought into view: when the focus comes back, the page stays where it is. */
    setReturnFocus: (previous: HTMLElement | SVGElement) => {
      const goal = this.goesTo && document.getElementById(this.goesTo)
      if (!goal)
        return previous
      goal.scrollIntoView({ block: 'nearest' })
      return goal
    },
  }

  protected pick(command: Command) {
    this.goesTo = command.goesTo
    this.run.emit(command)
  }
}
