import type { FunctionalComponent } from 'vue'
import type { ContentNode } from '../../../shared/fixture'
import { h } from 'vue'

/** The elements of the content of a modal. */
export const NodeList: FunctionalComponent<{ nodes: ContentNode[], close: () => void }> = ({ nodes, close }) =>
  nodes.map(({ tag, id, class: className, text, type, value, method, focusOnMount, onClick, onKeydown, onMousedown, children }) => h(tag, {
    id,
    class: className,
    type: tag === 'button' && !value ? 'button' : type,
    value,
    method,
    onClick: onClick && (() => onClick(close)),
    onKeydown,
    onMousedown,
    onVnodeMounted: focusOnMount ? vnode => vnode.el!.focus() : undefined,
  }, children ? h(NodeList, { nodes: children, close }) : text))
NodeList.props = ['nodes', 'close']
