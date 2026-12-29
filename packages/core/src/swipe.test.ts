// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSwipe } from './swipe'

function swipeable() {
  const el = document.createElement('div')
  document.body.append(el)
  Object.defineProperty(el, 'offsetWidth', { value: 200 })
  const update = vi.fn()
  const close = vi.fn()
  const swipe = createSwipe({ element: () => el, content: () => el, options: () => ({ swipeToClose: 'right' }), update, close })
  el.addEventListener('mousedown', swipe.onStart)
  return { el, update, close }
}

function mouse(target: EventTarget, type: string, clientX: number) {
  target.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX, clientY: 0 }))
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('createSwipe()', () => {
  it('ends a mouse swipe released outside the element', () => {
    const { el, update, close } = swipeable()

    mouse(el, 'mousedown', 0)
    mouse(document.body, 'mousemove', 80)
    expect(update).toHaveBeenCalledWith({ swipeOffset: -80 })
    mouse(document.body, 'mouseup', 80)

    expect(close).toHaveBeenCalled()
    expect(update).toHaveBeenLastCalledWith({ swiping: false })
  })
})
