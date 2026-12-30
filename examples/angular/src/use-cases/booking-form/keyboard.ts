import { showField } from '../../lib/show-field'

/**
 * Tells the styles how much the on-screen keyboard covers, as `--keyboard`: browsers lay it over the page rather than
 * make the page smaller.
 */
export function followKeyboard(signal?: AbortSignal) {
  const viewport = window.visualViewport!
  const { style } = document.documentElement

  function update() {
    /** Zoomed in, the visitor sees a part of the page as well, but without a keyboard. */
    const covered = viewport.scale > 1.1 ? 0 : Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)
    style.setProperty('--keyboard', `${covered}px`)
    return covered
  }

  function resize() {
    /** The browser scrolled to the field while there was still more room. */
    if (update())
      showField({ target: document.activeElement })
  }

  update()
  viewport.addEventListener('resize', resize, { signal })
  viewport.addEventListener('scroll', update, { signal })
  signal?.addEventListener('abort', () => style.removeProperty('--keyboard'))
}
