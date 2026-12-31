import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  /** Relative, so that the build also works below a path. */
  base: './',
  plugins: [react()],
})
