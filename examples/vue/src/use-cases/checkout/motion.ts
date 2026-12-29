import { reducedMotion } from '../../lib/motion'

/** Shakes its head: the answer to somebody who tries to close what has to stay. A second one adds to the first. */
export function nudge(element: HTMLElement) {
  element.animate(
    reducedMotion() ? { opacity: [1, 0.6, 1] } : { translate: ['0', '-.75rem', '.5rem', '-.25rem', '0'] },
    { duration: 320, easing: 'ease-out', composite: 'add' },
  )
}

/** Folds up, for whoever takes the element out of the page once that is done. */
export function collapse(element: HTMLElement) {
  return element.animate(
    reducedMotion()
      ? { opacity: 0 }
      : [{ height: `${element.offsetHeight}px`, overflow: 'clip' }, { height: 0, paddingBlock: 0, opacity: 0, overflow: 'clip' }],
    { duration: 240, easing: 'cubic-bezier(.2, .9, .25, 1)', fill: 'forwards' },
  ).finished
}
