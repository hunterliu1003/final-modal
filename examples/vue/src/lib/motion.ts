/** The `--ease` of theme.css. */
export const EASE = 'cubic-bezier(.2, .9, .25, 1)'

/** For motion that JavaScript drives: theme.css already covers what CSS does. */
export function reducedMotion() {
  return matchMedia('(prefers-reduced-motion: reduce)').matches
}
