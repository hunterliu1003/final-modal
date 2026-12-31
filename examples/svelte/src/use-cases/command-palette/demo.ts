import type { Artwork } from '../../art'
import type { Command, CommandGroup } from './commands'
import { artImage, artworks } from '../../art'

const rooms = [...new Set(artworks.map(({ room }) => room))].sort().concat('Storage')
export const sortings = { title: 'Title', artist: 'Artist', date: 'Date' }
export type Sorting = keyof typeof sortings
export type Theme = 'light' | 'dark' | 'system'

export const shortcut = navigator.userAgent.includes('Mac') ? '⌘K' : 'Ctrl K'

/** The id of a command names what it does, and to what: `sort:artist`. */
const command = (id: string, label: string, icon: string, more?: Partial<Command>): Command => ({ id, label, icon, ...more })

/** What the palette offers while a work is selected. */
export function commandsFor(selected: string | undefined): CommandGroup[] {
  const work = artworks.find(({ slug }) => slug === selected)
  return [
    ...work
      ? [{
          label: work.title,
          commands: [
            command('move', 'Move to a room', 'map-pin', {
              keywords: 'gallery location',
              children: [{ label: 'Move to', commands: rooms.map(room => command(`move:${room}`, room, 'map-pin')) }],
            }),
            command('favorite', 'Add to favorites', 'heart', { keywords: 'save like' }),
          ],
        }]
      : [],
    {
      label: 'Works',
      commands: artworks.map(({ slug, title, artist }) => ({
        id: `select:${slug}`,
        label: title,
        hint: artist,
        image: artImage(slug),
        keywords: artist,
        goesTo: slug,
      })),
    },
    {
      label: 'View',
      commands: [
        command('sort', 'Sort by', 'list', {
          children: [{ label: 'Sort by', commands: Object.entries(sortings).map(([id, label]) => command(`sort:${id}`, label, 'list')) }],
        }),
        command('theme', 'Theme', 'sun', {
          keywords: 'appearance color mode',
          children: [{
            label: 'Theme',
            commands: [
              command('theme:light', 'Light', 'sun'),
              command('theme:dark', 'Dark', 'moon'),
              command('theme:system', 'As the system', 'monitor'),
            ],
          }],
        }),
      ],
    },
  ]
}

export function sortWorks(works: Artwork[], sorting: Sorting) {
  return [...works].sort((a, b) => sorting === 'date' ? a.year - b.year : a[sorting].localeCompare(b[sorting]))
}
