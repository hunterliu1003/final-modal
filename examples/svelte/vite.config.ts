import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vite'

export default defineConfig({
  /** Relative, so that the build also works below a path. */
  base: './',
  plugins: [svelte()],
})
