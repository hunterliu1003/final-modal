import type { Command, CommandGroup } from './commands'
import { FinalModal } from '@final-modal/solid'
import { CommandList } from './CommandList'
import './command-palette.css'

interface CommandPaletteProps {
  groups: CommandGroup[]
  placeholder: string
  onRun: (command: Command) => void
}

export function CommandPalette(props: CommandPaletteProps) {
  let goesTo: string | undefined

  /** Only what a command goes to is brought into view: when the focus comes back, the page stays where it is. */
  function setReturnFocus(previous: HTMLElement | SVGElement) {
    const goal = goesTo && document.getElementById(goesTo)
    if (!goal)
      return previous
    goal.scrollIntoView({ block: 'nearest' })
    return goal
  }

  return (
    <FinalModal
      class="palette"
      overlayClass="palette__overlay"
      contentClass="palette__content"
      contentTransition="palette"
      focusTrap={{ initialFocus: 'input', preventScroll: true, setReturnFocus }}
      onBeforeOpen={() => {
        goesTo = undefined
      }}
      aria-label="Command palette"
    >
      {({ close }) => (
        <CommandList
          groups={props.groups}
          placeholder={props.placeholder}
          onRun={(command) => {
            goesTo = command.goesTo
            props.onRun(command)
            close()
          }}
        />
      )}
    </FinalModal>
  )
}
