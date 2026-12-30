export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  /** On a phone they cover the links at the bottom of the modal. */
  devtools: { enabled: false },
  modules: ['@final-modal/vue/nuxt'],
  css: [
    '@fontsource-variable/newsreader/standard.css',
    '~/fonts.css',
    '~/theme.css',
    '~/icons.css',
  ],
  /** With the styles in a file, Chrome at times draws a button in its own gray first, and fades from there. */
  features: { inlineStyles: true },
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      titleTemplate: '%s · Atrium',
      viewport: 'width=device-width, initial-scale=1, viewport-fit=cover',
    },
  },
  /** The pages fetch nothing. Their payload would be a file that a browser loads for no use, as Safari then says. */
  experimental: { payloadExtraction: false },
  runtimeConfig: {
    public: {
      /** Canonical links and Open Graph images have to be absolute. Set NUXT_PUBLIC_SITE_URL to where yours is. */
      siteUrl: 'https://atrium.example',
    },
  },
})
