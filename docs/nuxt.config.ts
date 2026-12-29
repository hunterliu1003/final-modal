import { site } from './site'
import { SITES } from './sites'

const { title, url } = SITES[site]

export default defineNuxtConfig({
  extends: ['docus'],
  modules: [
    /** docus turns its AI assistant on whenever the build sees VERCEL_OIDC_TOKEN, but these docs have no assistant backend. */
    (_options, nuxt) => {
      nuxt.hook('modules:done', () => {
        nuxt.options.runtimeConfig.public.assistant = { ...nuxt.options.runtimeConfig.public.assistant, enabled: false }
      })
    },
  ],
  site: { name: title, url },
  runtimeConfig: {
    public: { fmSite: site },
  },
  content: {
    build: {
      markdown: {
        highlight: {
          langs: ['bash', 'diff', 'json', 'js', 'ts', 'tsx', 'html', 'css', 'vue', 'svelte', 'astro', 'angular-ts', 'angular-html', 'shell', 'mdc', 'md', 'yaml'],
        },
      },
    },
  },
  components: [
    {
      path: '~/components/content',
      global: true,
      pathPrefix: false,
    },
    '~/components',
  ],
})
