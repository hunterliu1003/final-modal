import { rmSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { appsOf } from './modules/content/examples'
import { site } from './site'
import { SITES } from './sites'

const { title, url } = SITES[site]

/** docus takes the address of the site from here, and for the sitemap from nowhere else. */
process.env.NUXT_SITE_URL = url

/** Nuxt Content knows a page that it has parsed by the text of that file, and these pages have parts of other files in them. */
rmSync(path.join(import.meta.dirname, '.data/content'), { recursive: true, force: true })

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
  site: { name: title },
  runtimeConfig: {
    public: { fmSite: site },
  },
  content: {
    build: {
      markdown: {
        highlight: {
          theme: { default: 'github-light-high-contrast', light: 'github-light-high-contrast', dark: 'github-dark-default' },
          langs: ['bash', 'diff', 'json', 'js', 'ts', 'tsx', 'html', 'css', 'vue', 'vue-html', 'svelte', 'astro', 'angular-ts', 'angular-html', 'shell', 'mdc', 'md', 'yaml'],
        },
      },
    },
  },
  icon: {
    /** An icon that comes too late is missing in the static page. */
    fetchTimeout: 20_000,
  },
  nitro: {
    /** Built by scripts/build-examples.mjs. Without `fallthrough`, browsers would keep their pages for a year. */
    publicAssets: appsOf(site).map(name => ({ baseURL: `/examples/${name}`, dir: path.join(import.meta.dirname, '.examples', name), fallthrough: true })),
    prerender: { ignore: ['/examples/'] },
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
