import { createAttachmentKey } from 'svelte/attachments'

/** Puts a style in place of the one before, and leaves alone what neither the user nor the modal has written. */
function replaceStyle({ style }: HTMLElement, before: string, after: string) {
  if (before === after)
    return
  const [written, others] = [before, style.cssText].map((text) => {
    const { style } = document.createElement('i')
    style.cssText = text
    return style
  })
  for (const name of Array.from(written!))
    others!.removeProperty(name)
  style.cssText = `${others!.cssText} ${after}`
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
