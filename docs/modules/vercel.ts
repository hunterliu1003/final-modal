import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { defineNuxtModule } from '@nuxt/kit'

/** What the static preset leaves out. */
export default defineNuxtModule({
  setup(_options, nuxt) {
    nuxt.hook('nitro:init', (nitro) => {
      if (nitro.options.preset !== 'vercel-static')
        return
      nitro.hooks.hook('compiled', () => {
        const file = path.join(nitro.options.output.dir, 'config.json')
        const config = JSON.parse(readFileSync(file, 'utf8'))
        /** The files of the example apps that have a hash in their name. */
        config.routes.unshift({
          src: '/examples/.+/(assets|_astro|_nuxt|_next/static|_app/immutable)/.+',
          headers: { 'cache-control': 'public, max-age=31536000, immutable' },
          continue: true,
        })
        /** Without it, Vercel answers with a line of text of its own. */
        config.routes.push({ src: '/.*', dest: '/404.html', status: 404 })
        writeFileSync(file, JSON.stringify(config, null, 2))
      })
    })
  },
})
