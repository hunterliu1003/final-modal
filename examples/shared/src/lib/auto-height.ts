/** Keeps a box as high as its content, so that a CSS transition of its height follows every change. */
export function autoHeight(box: HTMLElement, content: HTMLElement) {
  const observer = new ResizeObserver(() => {
    box.style.height = `${content.offsetHeight}px`
  })
  observer.observe(content)
  return () => observer.disconnect()
}
