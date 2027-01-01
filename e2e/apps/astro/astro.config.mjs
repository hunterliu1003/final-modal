import process from 'node:process'
import react from '@astrojs/react'
import vue from '@astrojs/vue'
import { defineConfig } from 'astro/config'

/** `@final-modal/vue?copy` is a second copy of it and of what it depends on, as on a page where two bundles brought their own. */
const copies = {
  name: 'copies',
  enforce: 'pre',
  async resolveId(source, importer, options) {
    if (!/@final-modal\/.*\?copy$/.test(source) && !(importer?.endsWith('?copy') && /^(?:\.|@final-modal\/)/.test(source)))
      return
    const { id } = await this.resolve(source.replace('?copy', ''), importer?.replace('?copy', ''), { ...options, skipSelf: true })
    return `${id}?copy`
  },
}

export default defineConfig({
  integrations: [react(), vue({ appEntrypoint: '/src/vue' })],
  server: { port: Number(process.env.E2E_PORT ?? 4340) },
  vite: { plugins: [copies] },
})
