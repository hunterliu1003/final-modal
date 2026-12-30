import { artwork } from '../../art'

export const work = artwork('unicorn')

export const about = [
  'A chain holds him to a tree, and a fence keeps him in. But the chain is loose, and the fence is low enough to jump. He could leave, and he stays.',
  'The red on his coat is not blood. It drips from the ripe pomegranates overhead, which stood for marriage and children, like the orchids and thistles in the grass.',
]

export const facts = {
  Made: 'Designed in France, woven in the southern Netherlands',
  Material: work.medium,
  Size: work.size,
  Where: work.room,
}

/** `.example` is a domain that nobody can own. */
export const link = 'https://atrium.example/unicorn'
export const citation = `${work.title}, ${work.date}. ${work.medium}. Atrium. ${link}`

export interface List {
  id: number
  name: string
  /** Their slugs, in the order they were saved. */
  works: string[]
}

/** New ones each time, because saving changes them. */
export function firstLists(): List[] {
  return [
    { id: 0, name: 'To see on Sunday', works: ['great-wave', 'harvesters', 'dance-class', 'young-woman-with-a-water-pitcher'] },
    { id: 1, name: 'With the kids', works: ['hippo', 'ejiri'] },
  ]
}

interface Chapter {
  title: string
  text: string
}

export const hunt: Chapter[] = [
  {
    title: 'The Hunters Enter the Woods',
    text: 'Richly dressed noblemen set out with spears, horns and greyhounds. Behind them there is no landscape, only trees and flowers on dark green, as in the last tapestry.',
  },
  {
    title: 'The Unicorn Purifies Water',
    text: 'They find him at a fountain, dipping his horn into the water that runs from it. The horn was said to draw out poison, so the lions, the stag and the rabbits wait for him before they drink.',
  },
  {
    title: 'The Unicorn Crosses a Stream',
    text: 'The chase begins. He flees through the water, with hunters and hounds on both banks and spears from every side.',
  },
  {
    title: 'The Unicorn Defends Himself',
    text: 'Surrounded, he fights back. He kicks out behind him and runs his horn into a greyhound.',
  },
  {
    title: 'The Unicorn Surrenders to a Maiden',
    text: 'What spears could not do, a maiden can: in an enclosed garden he lets her tame him. Only two pieces of this tapestry are left.',
  },
  {
    title: 'The Hunters Return to the Castle',
    text: 'The hunters kill him, and bring him home over the back of a horse. A lord and a lady come out to meet them.',
  },
  {
    title: 'The Unicorn Rests in a Garden',
    text: 'And here he is, alive and alone. Some see him risen from the dead, others a lover who is glad to be caught. It may also be that this tapestry was never part of the hunt.',
  },
]

export const mysteries: Chapter[] = [
  {
    title: 'Two letters without a name',
    text: 'An A and a backward E, tied together with a cord, are in every one of the seven. Here they hang in the tree. They probably stand for the people who ordered the tapestries, but nobody knows who that was.',
  },
  {
    title: 'Three plants for every color',
    text: 'Weld gave the yellow, madder the red and woad the blue. With them the weavers made more than a hundred kinds of plants grow. Botanists can name eighty-five.',
  },
  {
    title: 'A barn in the 1850s',
    text: 'The tapestries were looted from a château in the French Revolution. It is said that they were used to cover potatoes. Sixty years later they turned up in a barn.',
  },
  {
    title: 'And a frog',
    text: 'It sits among the violets, at the lower right.',
  },
]
