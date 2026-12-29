import type { RendererElement } from 'vue'
import { getCurrentInstance } from 'vue'

/**
 * Whether the server has dropped what Vue teleported, as the one of Astro does. Vue before 3.5.47 takes
 * the next elements of the target for the modal then, and removes them. This leaves a place to
 * hydrate for a component that renders nothing until it has mounted.
 */
export function isTeleportDropped(target: string | RendererElement | null | undefined | false): boolean {
  const start = getCurrentInstance()!.vnode.el as Comment | null
  if (!target || !start?.isConnected || start.data !== 'teleport start' || hasTeleported(target))
    return false
  start.nextSibling!.remove()
  return true
}

function hasTeleported(target: string | RendererElement) {
  const element: Element | null = typeof target === 'string' ? document.querySelector(target) : target as Element
  return Array.from(element?.childNodes ?? []).some(node => (node as Comment).data === 'teleport anchor')
}
