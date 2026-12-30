import type { Artwork } from '../../art'
import type { ViewerImage } from './image-viewer'
import { artImage, artwork } from '../../art'

export interface Work extends Artwork, ViewerImage {}

/** The wall in its order, with what a visitor who cannot see it would want to know. */
const wall = {
  'great-wave': 'A huge blue wave with foam like claws rears up over three long boats full of rowers. Mount Fuji stands small and white in the trough behind them.',
  'chariot-of-apollo': 'Four pale horses climb through a hazy sky of blue and peach. Far below them, at the end of thin reins, a figure stands in a chariot with one arm raised high.',
  'sudden-shower': 'People hurry over a curved wooden bridge under umbrellas, hats and a straw mat. The rain falls in thin black lines, and a man poles a raft down the wide green river.',
  'unicorn': 'A white unicorn with a long twisted horn rests inside a low round fence, tied to a slender tree. The dark ground around it is packed with small flowers.',
  'wheat-field-with-cypresses': 'Golden wheat leans in the wind in front of silvery bushes and two dark cypresses. White and blue clouds swirl over a line of blue hills.',
  'ejiri': 'Travelers on a path through the fields bend against a gust. It strips the leaves from two thin trees and carries a hat and sheets of paper into the sky. Mount Fuji is a single line.',
  'harvesters': 'Farm workers eat in the shade of a pear tree, and one sleeps stretched out on the ground. Around them others cut and bundle tall yellow wheat above a wide green valley.',
  'hippo': 'A small figure of a hippopotamus, glazed bright turquoise, with flowers and leaves of water plants drawn on its back and face in black.',
  'cypresses': 'Two dark green cypresses twist upward like flames, the taller one cut off by the top edge. A thin yellow moon hangs in a turquoise sky with pink clouds.',
  'dance-class': 'A crowded ballet studio with green walls. One dancer holds a pose before an old man who leans on a tall stick, while the others wait and look on in their white skirts.',
  'still-life-with-apples': 'Yellow, orange and red apples lie across a rumpled white cloth. Behind them a pot of pink primroses with large dark leaves stands against a blue-green wall.',
  'irises': 'A big bunch of blue irises spills out of a white jug on a green table. The wall behind is almost white.',
  'young-woman-with-a-water-pitcher': 'A woman in a white linen cap opens a window with one hand and holds a brass pitcher with the other. A red patterned rug covers the table, and a map hangs on the wall.',
  'irises-at-yatsuhashi': 'Deep blue irises with bright green leaves grow in clumps across the six gold panels of a folding screen. A gray plank bridge zigzags between them.',
}

export const works: Work[] = Object.entries(wall).map(([slug, alt]) => ({
  ...artwork(slug),
  alt,
  small: artImage(slug),
  large: artImage(slug, 1400),
}))

export function thumbnail(index: number) {
  return document.getElementById(works[index]!.slug)
}
