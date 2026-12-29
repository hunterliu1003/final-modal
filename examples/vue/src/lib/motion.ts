/** For motion that JavaScript drives: theme.css already covers what CSS does. */
export function reducedMotion() {
  return matchMedia('(prefers-reduced-motion: reduce)').matches
}
