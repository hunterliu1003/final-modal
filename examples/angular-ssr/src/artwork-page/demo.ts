/** A walk through the museum, as the page of the collection hangs it. Previous and next follow it. */
export const walk = [
  {
    wing: 'East Wing',
    text: 'Ink, gold leaf and a good deal of weather.',
    works: ['great-wave', 'ejiri', 'sudden-shower', 'irises-at-yatsuhashi'],
  },
  {
    wing: 'North Hall',
    text: 'From Van Gogh back to Bruegel: three centuries in five rooms.',
    works: [
      'wheat-field-with-cypresses',
      'cypresses',
      'irises',
      'still-life-with-apples',
      'chariot-of-apollo',
      'dance-class',
      'young-woman-with-a-water-pitcher',
      'harvesters',
    ],
  },
  {
    wing: 'West Wing',
    text: 'One unicorn, one hippopotamus. Neither has moved in years.',
    works: ['unicorn', 'hippo'],
  },
]

export const order = walk.flatMap(({ works }) => works)

/** The walk is a round: the first work comes after the last. */
export function neighbors(slug: string) {
  const index = order.indexOf(slug)
  return { previous: order.at(index - 1)!, next: order[(index + 1) % order.length]! }
}
