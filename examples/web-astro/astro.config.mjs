import { defineConfig } from 'astro/config'

export default defineConfig({
  /** Canonical links and Open Graph images have to be absolute. Set it to where yours is. */
  site: 'https://atrium.example',
  /** With the styles in a file, Chrome at times draws a button in its own gray first, and fades from there. */
  build: { inlineStylesheets: 'always' },
  prefetch: { prefetchAll: true },
  /** On a phone it covers the links at the bottom of the modal. */
  devToolbar: { enabled: false },
})
