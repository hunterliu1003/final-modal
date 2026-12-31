/** Keeps a box as high as its content, so that a CSS transition of its height follows every change. */
export function autoHeight(box: HTMLElement, content: HTMLElement) {
  const observer = new ResizeObserver(() => {
    /** None while it is not displayed: it would grow out of nothing once it is again. */
    box.style.height = content.offsetHeight ? `${content.offsetHeight}px` : ''
  })
  observer.observe(content)
  return () => observer.disconnect()
}
