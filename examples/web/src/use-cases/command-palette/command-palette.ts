import type { FinalModalElement } from '@final-modal/web'
import type { Command, CommandGroup } from './commands'
import { autoHeight } from '../../lib/auto-height'
import { search } from './commands'
import './command-palette.css'

interface CommandPaletteOptions {
  /** Asked for each time it opens. */
  getGroups: () => CommandGroup[]
  onRun: (command: Command) => void
}

export function makeCommandPalette(palette: FinalModalElement, { getGroups, onRun }: CommandPaletteOptions) {
  const input = palette.querySelector('input')!
  const backButton = palette.querySelector<HTMLElement>('.palette__path')!
  const searchIcon = palette.querySelector<HTMLElement>('.icon--search')!
  const results = palette.querySelector<HTMLElement>('.palette__results')!
  const empty = palette.querySelector<HTMLElement>('.palette__empty')!
  const esc = palette.querySelector('.palette__esc')!
  const status = palette.querySelector('[role="status"]')!
  let list = palette.querySelector<HTMLElement>('.palette__list')!
  const [groupTemplate, commandTemplate] = list.querySelectorAll('template')

  let groups: CommandGroup[]
  /** The commands whose children are shown, from the outermost to the innermost. */
  let path: Command[]
  let commands: Command[]
  let options: HTMLElement[]
  let active: number
  let goesTo: string | undefined

  palette.focusTrap = {
    preventScroll: true,
    /** Only what a command goes to is brought into view: when the focus comes back, the page stays where it is. */
    setReturnFocus(previous) {
      const goal = goesTo && document.getElementById(goesTo)
      if (!goal)
        return previous
      goal.scrollIntoView({ block: 'nearest' })
      return goal
    },
  }

  palette.addEventListener('beforeopen', () => {
    groups = getGroups()
    goesTo = undefined
    if (palette.status === 'closed') {
      path = []
      showLevel('forward')
    }
    /** Opened again while it leaves, it still has what was typed. */
    else if (!path.length) {
      showResults()
    }
  })

  function choose(command: Command) {
    if (command.children) {
      path.push(command)
      showLevel('forward')
      return
    }
    goesTo = command.goesTo
    onRun(command)
    palette.close()
  }

  function back() {
    path.pop()
    showLevel('back')
    input.focus()
  }

  function showLevel(direction: 'forward' | 'back') {
    const parent = path.at(-1)
    backButton.hidden = !parent
    searchIcon.hidden = !!parent
    if (parent) {
      backButton.ariaLabel = `Back from ${parent.label}`
      backButton.lastElementChild!.textContent = parent.label
    }
    input.placeholder = parent ? 'Search' : input.ariaLabel!
    input.value = ''
    esc.textContent = parent ? 'to go back' : 'to close'

    /** A new one, so that its animation starts again. */
    const next = list.cloneNode() as HTMLElement
    next.dataset.direction = direction
    list.replaceWith(next)
    list = next
    showResults()
  }

  function showResults() {
    const found = search(path.at(-1)?.children ?? groups, input.value)
    commands = found.flatMap(group => group.commands)
    options = commands.map(createOption)
    list.replaceChildren(...found.map(createGroup))
    list.scrollTop = 0
    setActive(0)

    empty.hidden = commands.length > 0
    empty.textContent = `Nothing matches “${input.value}”`
    const count = commands.length === 1 ? '1 result' : `${commands.length} results`
    /** A screen reader says every change of it. */
    if (status.textContent !== count)
      status.textContent = count
  }

  function createGroup({ label, commands: own }: CommandGroup) {
    const group = document.importNode(groupTemplate.content, true).firstElementChild!
    group.ariaLabel = label
    group.firstElementChild!.textContent = label
    group.append(...own.map(command => options[commands.indexOf(command)]))
    return group
  }

  function createOption(command: Command, index: number) {
    const option = document.importNode(commandTemplate.content, true).firstElementChild as HTMLElement
    const [image, icon, name, hint, arrow] = option.children
    option.id = `${list.id}-${index}`
    name.textContent = command.label
    if (command.image) {
      (image as HTMLImageElement).src = command.image
      icon.remove()
    }
    else {
      image.remove()
      icon.classList.add(`icon--${command.icon}`)
    }
    if (command.hint)
      hint.textContent = command.hint
    else
      hint.remove()
    if (!command.children)
      arrow.remove()

    option.addEventListener('click', () => choose(command))
    option.addEventListener('mousemove', ({ movementX, movementY }) => {
      /** In WebKit it also comes, without any movement, for what the list scrolls under the mouse. */
      if (movementX || movementY)
        setActive(index)
    })
    return option
  }

  function setActive(index: number) {
    active = index
    options.forEach((option, i) => option.ariaSelected = `${i === index}`)
    input.setAttribute('aria-activedescendant', options[index]?.id ?? '')
  }

  function move(step: number) {
    setActive((active + step + commands.length) % commands.length)
    options[active].scrollIntoView({ block: 'nearest' })
  }

  input.addEventListener('input', showResults)
  input.addEventListener('keydown', (event) => {
    /** The keys of an input method: in Safari, the one that ends the word comes after the composition, and only its code tells. */
    if (event.isComposing || event.keyCode === 229)
      return
    if (event.key === 'ArrowDown' && commands.length)
      move(1)
    else if (event.key === 'ArrowUp' && commands.length)
      move(-1)
    /** A key held down for a little too long is not for what it has just opened. */
    else if (event.repeat)
      return
    else if (event.key === 'Enter' && commands.length)
      choose(commands[active])
    else if (path.length && (event.key === 'Escape' || (event.key === 'Backspace' && !input.value)))
      back()
    else
      return
    event.preventDefault()
    /** Esc leaves a submenu before it closes the modal. */
    event.stopPropagation()
  })
  backButton.addEventListener('click', back)

  /** The mouse does not take the focus from the search field. */
  results.addEventListener('mousedown', event => event.preventDefault())
  autoHeight(results, results.querySelector('div')!)
}
