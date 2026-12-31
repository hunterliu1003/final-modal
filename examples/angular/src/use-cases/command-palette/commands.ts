export interface Command {
  id: string
  label: string
  /** Shown at the end of its row. */
  hint?: string
  icon?: string
  image?: string
  /** It is also found by these words. */
  keywords?: string
  /** It opens these, rather than being run. */
  children?: CommandGroup[]
  /** The id of what it leads to on the page: that gets the focus, and not what had it before. */
  goesTo?: string
}

export interface CommandGroup {
  label: string
  commands: Command[]
}

const words = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean)

/** What the commands open, a group for each of them. */
function inside(groups: CommandGroup[]): CommandGroup[] {
  return groups.flatMap(group => group.commands).flatMap(({ label, children = [] }) => [
    { label, commands: children.flatMap(group => group.commands) },
    ...inside(children),
  ])
}

/** The commands with a word that starts with each word of the query, also those inside other commands. */
export function search(groups: CommandGroup[], query: string): CommandGroup[] {
  const wanted = words(query)
  if (!wanted.length)
    return groups

  return [...groups, ...inside(groups)]
    .map(({ label, commands }) => ({
      label,
      commands: commands.filter((command) => {
        const own = words(`${command.label} ${command.keywords ?? ''}`)
        return wanted.every(word => own.some(ownWord => ownWord.startsWith(word)))
      }),
    }))
    .filter(({ commands }) => commands.length)
}
