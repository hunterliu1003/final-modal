/** Puts a style in place of the one before, and leaves alone what neither the user nor the modal has written. */
export function replaceStyle({ style }: HTMLElement, before: string, after: string) {
  if (before === after)
    return
  const { style: written } = document.createElement('i')
  written.cssText = before
  const others = Array.from(style)
    .filter(name => !written.getPropertyValue(name))
    .map(name => `${name}: ${style.getPropertyValue(name)}${style.getPropertyPriority(name) && ' !important'}; `)
  style.cssText = others.join('') + after
}
