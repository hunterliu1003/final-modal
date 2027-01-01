import path from 'node:path'
import { addTemplate, defineNuxtModule } from '@nuxt/kit'
import { compose } from './compose'
import { pagesOfSites } from './pages'

/** Puts the pages together that several sites share, before they are parsed. */
export default defineNuxtModule({
  setup(_options, nuxt) {
    nuxt.hook('content:file:beforeParse', ({ file }) => {
      if (file.id.endsWith('.md'))
        file.body = compose(file.body)
    })
    nuxt.hook('content:file:afterParse', ({ file, content }) => {
      content.source = path.relative(path.join(nuxt.options.rootDir, 'content'), file.path)
    })
    addTemplate({ filename: 'site-pages.mjs', getContents: () => `export const pages = ${JSON.stringify(pagesOfSites())}` })
    addTemplate({ filename: 'site-pages.d.ts', getContents: () => 'export const pages: Record<string, string[]>' })
  },
})
