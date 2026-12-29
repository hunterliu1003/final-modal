export const page = {
  title: 'The page behind',
  text: 'Its rows show whether it scrolls, and whether a click gets through to it.',
  rows: Array.from({ length: 40 }, (_, index) => `Row ${index + 1}`),
}

/** What the modal of a story says, by the name of the story. */
export const texts: Record<string, string> = {
  'Playground': 'Its options are in the controls.',
  'Bottom sheet': 'Swipe it down to close it.',
  'Full screen': 'It slides in from the side. Nobody would see an overlay, so it has none.',
  'Nested': 'Each one opens another. The second and the third keep their overlay, whatever opens on top of them. The last one can close them all.',
  'Long content': ['It scrolls. The page behind it does not, not even at the end.', '', ...Array.from({ length: 40 }, (_, index) => `Line ${index + 1}`)].join('\n'),
  'Page in use': 'Scroll the page, tick its rows, and move there with Tab while this stays open. Esc closes it when the focus is in it.',
  'In place': 'It is rendered where it is declared, and fills just the box around it.',
  'With a modal': 'A modal that opens from here lies on top of the dialog, and Esc closes that one first.',
  'Confirm': 'The page shows what you answer.',
  'By id': 'Whoever opened it knows nothing but its id.',
}

export const overlays = {
  auto: 'Of the open modals whose overlayBehavior is auto, only this one shows its overlay.',
  persist: 'Its overlayBehavior is persist: it keeps its overlay, whatever opens on top of it.',
}

/** How many tries to open or to close it are still in vain. */
export const refused = (left: number) => left > 0 ? `${left} more ${left > 1 ? 'tries' : 'try'} will be refused.` : 'The next try goes through.'
