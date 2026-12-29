import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  /** Relative, so that the build also works below a path. */
  base: './',
  plugins: [vue()],
})
