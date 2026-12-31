import solid from '@solidjs/vite-plugin'
import { fileRoutes } from 'filesystem-routing/vite'
import { defineConfig } from 'vite'
import { staticPages } from './static-pages.js'

export default defineConfig(({ mode }) => ({
  plugins: [
    solid({ ssr: true, start: { nodeServer: mode !== 'static' } }),
    /** The pages are small. In a file of its own, the one of a work would have to load before the modal can open. */
    fileRoutes({ types: true, codeSplitting: false }),
    mode === 'static' && staticPages(),
  ],
}))
