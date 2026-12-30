import { createAttachmentKey } from 'svelte/attachments'

/** Puts a style in place of the one before, and leaves alone what neither the user nor the modal has written. */
function replaceStyle({ style }: HTMLElement, before: string, after: string) {
  if (before === after)
    return
  const { style: written } = document.createElement('i')
  written.cssText = before
  const others = Array.from(style)
    .filter(name => !written.getPropertyValue(name))
    .map(name => `${name}: ${style.getPropertyValue(name)}${style.getPropertyPriority(name) && ' !important'}; `)
  style.cssText = others.join('') + after
}

/**
 * For an element that Svelte gives only its first style: a later one it would write as a whole, without the size that `resize: both` gives the element.
 * To spread before what the user gives the element, so that it runs before an attachment in there can write a style.
 */
export function followStyle(style: () => string | null | undefined) {
  return {
    [createAttachmentKey()]: (node: HTMLElement) => {
      let before = node.getAttribute('style') ?? ''
      /** A Content Security Policy can forbid the styles in the HTML of a server, but not those that a script sets. */
      if (before)
        node.style.cssText = before
      $effect.pre(() => {
        const after = style() ?? ''
        replaceStyle(node, before, after)
        before = after
      })
    },
  }
}
